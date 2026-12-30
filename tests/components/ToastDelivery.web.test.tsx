import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createAnimations } from 'thestralui/animations/css'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import {
  toast,
  Toast,
  type ToastRootProps,
} from '@thestralui/ui/components/overlays/toast/index'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

function mount(props: Partial<ToastRootProps> = {}) {
  return render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Toast duration={400} reducedMotion {...props}>
        <Toast.Viewport data-testid="list" portalToRoot={false}>
          {props.children ?? <Toast.List />}
        </Toast.Viewport>
      </Toast>
    </ThestralUIProvider>
  )
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  toast.dismiss()
  vi.useRealTimers()
})

test('a descendant can publish in its initial effect', () => {
  function Publish() {
    React.useEffect(() => {
      toast('Mounted')
    }, [])
    return null
  }
  const page = mount({
    children: (
      <>
        <Publish />
        <Toast.List />
      </>
    ),
  })
  expect(page.getByText('Mounted')).toBeTruthy()
})

test('onDismiss can publish a replacement with the same ID', () => {
  const page = mount({
    children: (
      <Toast.List
        renderItem={({ toast: note, handleClose }) => (
          <button type="button" onClick={handleClose}>
            {String(note.title)}
          </button>
        )}
      />
    ),
  })
  act(() => {
    toast('old', { id: 'same', onDismiss: () => toast('new', { id: 'same' }) })
  })
  fireEvent.click(page.getByText('old'))
  advance(300)
  expect(page.getByText('new')).toBeTruthy()
})

test('imperative dismissal invokes onDismiss once and does not also expire', () => {
  const onDismiss = vi.fn()
  const onAutoClose = vi.fn()
  mount()
  act(() => {
    toast('Old', { id: 'remove', duration: 100, onDismiss, onAutoClose })
  })
  act(() => {
    toast.dismiss('remove')
  })
  advance(20)
  advance(150)
  expect(onDismiss).toHaveBeenCalledOnce()
  expect(onAutoClose).not.toHaveBeenCalled()
})

test('an exiting card cannot fire its auto-close handler', () => {
  const onAutoClose = vi.fn()
  mount()
  act(() => {
    toast('Old', { duration: 100, onAutoClose })
  })
  act(() => {
    toast.dismiss()
  })
  advance(150)
  expect(onAutoClose).not.toHaveBeenCalled()
})

test('stack limit pauses cards until they are visible', () => {
  const onAutoClose = vi.fn()
  mount({ visibleToasts: 1 })
  act(() => {
    toast('Back', { onAutoClose })
    toast('Front', { duration: Infinity, id: 'front' })
  })
  advance(450)
  expect(onAutoClose).not.toHaveBeenCalled()
  act(() => {
    toast.dismiss('front')
  })
  advance(20)
  advance(200)
  advance(400)
  expect(onAutoClose).toHaveBeenCalledOnce()
})

test('a same-duration replacement starts its own full countdown', () => {
  const onAutoClose = vi.fn()
  mount()
  act(() => {
    toast('Old', { id: 'same' })
  })
  advance(350)
  act(() => {
    toast('New', { id: 'same', onAutoClose })
  })
  advance(100)
  expect(onAutoClose).not.toHaveBeenCalled()
  advance(300)
  expect(onAutoClose).toHaveBeenCalledOnce()
})

test('always expanded toasts expire when idle', () => {
  const onAutoClose = vi.fn()
  mount({ expand: true })
  act(() => {
    toast('Timed', { onAutoClose })
  })
  advance(400)
  expect(onAutoClose).toHaveBeenCalledOnce()
})

test('removing down to one card during cooldown resumes the survivor', () => {
  const onAutoClose = vi.fn()
  const page = mount()
  act(() => {
    toast('Back', { onAutoClose })
    toast('Front')
  })
  fireEvent.mouseEnter(page.getByTestId('list'))
  advance(60)
  fireEvent.keyDown(page.getByText('Front').closest('[role="status"]')!, {
    key: 'Escape',
  })
  // Escape moves focus into the survivor. Leave the viewport again before
  // the exit finishes, so there is no outstanding keyboard interaction.
  act(() => {
    ;(document.activeElement as HTMLElement).blur()
  })
  advance(250)
  expect(
    page.getByText('Back').closest('[data-expanded]')?.getAttribute('data-expanded')
  ).toBe('false')
  advance(400)
  expect(onAutoClose).toHaveBeenCalledOnce()
})

test('default list renders custom JSX with its original actions', () => {
  const click = vi.fn()
  const page = mount()
  act(() => {
    toast.custom(() => (
      <button type="button" onClick={click}>
        Retry
      </button>
    ))
  })
  fireEvent.click(page.getByText('Retry'))
  expect(click).toHaveBeenCalledOnce()
})

test('zero is valid in title and description', () => {
  const page = mount()
  act(() => {
    toast(0, { description: 0 })
  })
  expect(page.getAllByText('0')).toHaveLength(2)
})

test('message close button settings can override the root', () => {
  const page = mount({ closeButton: true })
  act(() => {
    toast('Locked', { closeButton: false })
  })
  expect(page.queryByRole('button')).toBeNull()
})

test('Toast.Close composes a caller press handler with dismissal', () => {
  const onPress = vi.fn()
  const onDismiss = vi.fn()
  const page = mount({
    children: (
      <Toast.List
        renderItem={({ toast: note, index }) => (
          <Toast.Item toast={note} index={index}>
            <Toast.Close onPress={onPress}>Close</Toast.Close>
          </Toast.Item>
        )}
      />
    ),
  })
  act(() => {
    toast('Close me', { onDismiss })
  })
  fireEvent.click(page.getByText('Close'))
  expect(onPress).toHaveBeenCalledOnce()
  expect(onDismiss).toHaveBeenCalledOnce()
})

test('basic CSS driver supports reduced motion without animated number hooks', () => {
  const basic = createThestralUI({
    ...getDefaultThestralUIConfig('web'),
    animations: createAnimations({ quick: 'ease-in 100ms' }),
  })
  const page = render(
    <ThestralUIProvider config={basic} defaultTheme="light">
      <Toast reducedMotion>
        <Toast.List />
      </Toast>
    </ThestralUIProvider>
  )
  act(() => {
    toast('No motion')
  })
  expect(page.getByText('No motion')).toBeTruthy()
})
