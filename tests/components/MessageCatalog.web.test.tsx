import '@testing-library/jest-dom'
import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { MessageProvider, ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { SystemStepper } from 'thestralui/glass/native'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { Toast, toast } from '@thestralui/ui/components/overlays/toast/index'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

beforeEach(() => {
  // jsdom has no layout observer. Slider registers one independently of its label.
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
})

afterEach(() => {
  cleanup()
  toast.dismiss()
  vi.unstubAllGlobals()
})

function Controls({ override = false }: { override?: boolean }) {
  return (
    <>
      <Dialog open>
        <Dialog.Close {...(override && { 'aria-label': 'Dismiss dialog' })} />
      </Dialog>
      <Toast>
        <Toast.Viewport {...(override && { label: 'Inbox' })}>
          <Toast.Close {...(override && { 'aria-label': 'Dismiss alert' })} />
        </Toast.Viewport>
      </Toast>
      <Slider defaultValue={[0, 100]}>
        <Slider.Thumb index={0} {...(override && { 'aria-label': 'From' })} />
        <Slider.Thumb index={1} />
      </Slider>
      <Slider defaultValue={[0, 50, 100]}>
        <Slider.Thumb index={1} />
      </Slider>
    </>
  )
}

test('preserves the English accessible names without a provider', async () => {
  render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Controls />
    </ThestralUIProvider>
  )
  await act(async () => {
    toast('Test')
  })
  expect(screen.getByRole('button', { name: 'Dialog Close' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Close toast' })).toBeVisible()
  expect(screen.getByRole('region', { name: 'Notifications alt+T' })).toBeVisible()
  for (const name of ['Minimum', 'Maximum', 'Value 2 of 3']) {
    expect(screen.getByRole('slider', { name })).toBeVisible()
  }
})

test('composes scoped translations and gives component labels precedence', async () => {
  const messages = {
    'dialog.close': 'Fermer',
    'toast.region': 'Avis',
    'toast.close': 'Fermer la notification',
    'slider.minimum': 'Début',
    'slider.maximum': 'Fin',
    'slider.value': 'Sur {total}, valeur {index}',
    'stepper.increase': 'Ajouter {label}',
  }
  const content = (override: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <MessageProvider messages={messages}>
        <MessageProvider messages={{ 'dialog.close': 'Fermer le dialogue' }}>
          <Controls override={override} />
          <SystemStepper label="Items $&" value={2} onValueChange={() => {}} />
        </MessageProvider>
      </MessageProvider>
    </ThestralUIProvider>
  )
  const view = render(content(false))
  await act(async () => {
    toast('Test')
  })
  expect(screen.getByRole('button', { name: 'Fermer le dialogue' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Ajouter Items $&' })).toBeVisible()
  expect(screen.getByRole('button', { name: messages['toast.close'] })).toBeVisible()
  expect(screen.getByRole('region', { name: 'Avis alt+T' })).toBeVisible()
  for (const name of ['Début', 'Fin', 'Sur 3, valeur 2']) {
    expect(screen.getByRole('slider', { name })).toBeVisible()
  }
  view.rerender(content(true))
  expect(screen.getByRole('button', { name: 'Dismiss dialog' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Dismiss alert' })).toBeVisible()
  expect(screen.getByRole('region', { name: 'Inbox alt+T' })).toBeVisible()
  expect(screen.getByRole('slider', { name: 'From' })).toBeVisible()
})

test('alert dialog actions are named by their visible text, not the close label', () => {
  render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <AlertDialog open>
        <AlertDialog.Portal>
          <AlertDialog.Content>
            <AlertDialog.Title>Delete draft?</AlertDialog.Title>
            <AlertDialog.Cancel>Keep</AlertDialog.Cancel>
            <AlertDialog.Action>Delete</AlertDialog.Action>
            <AlertDialog.Cancel aria-label="Keep the draft">Keep</AlertDialog.Cancel>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog>
    </ThestralUIProvider>
  )
  expect(screen.getByRole('button', { name: 'Keep' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Delete' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Keep the draft' })).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Dialog Close' })).toBeNull()
})

test('a slider value change does not pull focus back from another control', () => {
  render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider defaultValue={[5]} max={10}>
        <Slider.Track />
        <Slider.Thumb index={0} aria-label="Volume" />
      </Slider>
      <button type="button">Next</button>
    </ThestralUIProvider>
  )
  const thumb = screen.getByRole('slider', { name: 'Volume' })
  const next = screen.getByRole('button', { name: 'Next' })
  act(() => thumb.focus())
  // the change commits after focus has moved, as a deferred update does in a browser
  act(() => {
    fireEvent.keyDown(thumb, { key: 'Home' })
    next.focus()
  })
  expect(thumb).toHaveAttribute('aria-valuenow', '0')
  expect(next).toHaveFocus()
})

test('a dialog close gets the default label only without readable text', () => {
  render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Dialog open>
        <Dialog.Close testID="icon">
          <svg aria-hidden="true" />
        </Dialog.Close>
        <Dialog.Close testID="times">×</Dialog.Close>
        <Dialog.Close testID="cross">✕</Dialog.Close>
        <Dialog.Close testID="word">Done</Dialog.Close>
        <Dialog.Close testID="child-word" asChild>
          <button type="button">
            <span>閉じる</span>
          </button>
        </Dialog.Close>
        <Dialog.Close testID="explicit" aria-label="Dismiss">
          ×
        </Dialog.Close>
        <Dialog.Close testID="explicit-word" aria-label="Dismiss editor">
          Done
        </Dialog.Close>
      </Dialog>
    </ThestralUIProvider>
  )
  const name = (id: string) => screen.getByTestId(id).getAttribute('aria-label')
  expect(name('icon')).toBe('Dialog Close')
  expect(name('times')).toBe('Dialog Close')
  expect(name('cross')).toBe('Dialog Close')
  expect(name('word')).toBeNull()
  expect(screen.getByRole('button', { name: 'Done' })).toBe(screen.getByTestId('word'))
  expect(name('child-word')).toBeNull()
  expect(screen.getByRole('button', { name: '閉じる' })).toBe(
    screen.getByTestId('child-word')
  )
  expect(name('explicit')).toBe('Dismiss')
  expect(name('explicit-word')).toBe('Dismiss editor')
})

test('drawn thumbs announce the slider name and localized endpoint unless explicitly named', () => {
  render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <MessageProvider messages={{ 'slider.minimum': 'Début' }}>
        <Slider aria-label="Volume" value={[40]}>
          <Slider.Thumb />
        </Slider>
        <Slider aria-label="Prix" value={[10, 20]}>
          <Slider.Thumb index={0} />
          <Slider.Thumb index={1} aria-label="Limite" />
        </Slider>
      </MessageProvider>
    </ThestralUIProvider>
  )
  for (const name of ['Volume', 'Prix, Début', 'Limite']) {
    expect(screen.getByRole('slider', { name })).toBeVisible()
  }
})
