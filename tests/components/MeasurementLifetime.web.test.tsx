import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, FontLanguage } from 'thestralui/styling'
import { LinearGradient } from '@thestralui/ui/components/media/gradient/index'
import { Dimensions } from 'thestralui/react-native-web'
import { Portal } from 'thestralui/unstyled'
import { render, cleanup, fireEvent } from '@testing-library/react'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
import { GlassButton } from 'thestralui/glass/action'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

test('portals retain the originating font language and follow changes', () => {
  const scene = (language: string) => (
    <ThestralUIProvider config={config}>
      {createElement(
        FontLanguage,
        { body: language },
        <Portal>
          <b>Portaled</b>
        </Portal>
      )}
    </ThestralUIProvider>
  )
  const view = render(scene('ja'))
  expect(view.getByText('Portaled').closest('.t_lang-body-ja')).toBeTruthy()
  view.rerender(scene('es'))
  expect(view.getByText('Portaled').closest('.t_lang-body-es')).toBeTruthy()
})

test('unbound Dimensions subscriptions remove safely', () => {
  const change = vi.fn()
  const { addEventListener } = Dimensions
  const subscription = addEventListener('change', change)
  subscription.remove()
  window.dispatchEvent(new Event('resize'))
  expect(change).not.toHaveBeenCalled()
})

test('Dimensions publishes immutable snapshots', () => {
  const change = vi.fn()
  const subscription = Dimensions.addEventListener('change', change)
  const width = vi
    .spyOn(document.documentElement, 'clientWidth', 'get')
    .mockReturnValue(400)
  window.dispatchEvent(new Event('resize'))
  width.mockReturnValue(500)
  window.dispatchEvent(new Event('resize'))
  subscription.remove()
  window.dispatchEvent(new Event('resize'))
  expect(change).toHaveBeenCalledTimes(2)
  expect(change.mock.calls[0][0]).not.toBe(change.mock.calls[1][0])
  expect(change.mock.calls.map(([v]) => v.window.width)).toEqual([400, 500])
})
test('inline rectangular gradients keep paragraph ancestry and initial geometry on the server', () => {
  const box = document.createElement('div')
  box.innerHTML = renderToString(
    <ThestralUIProvider config={config} disableInjectCSS>
      <p>
        <LinearGradient
          render="span"
          width={200}
          height={100}
          colors={['red', 'blue']}
          end={[1, 1]}
        />
      </p>
    </ThestralUIProvider>
  )
  expect(box.querySelectorAll('p')).toHaveLength(1)
  const fill = box.querySelector<HTMLElement>('p > span > span')
  expect(fill?.style.backgroundImage).toContain('135deg')
})

test('inline rectangular gradients keep paragraph ancestry and initial geometry on the server from an explicit corner', () => {
  const box = document.createElement('div')
  box.innerHTML = renderToString(
    <ThestralUIProvider config={config} disableInjectCSS>
      <p>
        <LinearGradient
          render="span"
          width={200}
          height={100}
          colors={['red', 'blue']}
          start={[0, 0]}
          end={[1, 1]}
        />
      </p>
    </ThestralUIProvider>
  )
  expect(box.querySelectorAll('p')).toHaveLength(1)
  const fill = box.querySelector<HTMLElement>('p > span > span')
  expect(fill?.style.backgroundImage).toContain('116.565')
})
test('changing gradient colors updates one inline paint and invalid colors discard stale stops', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const scene = (first: string) => (
    <ThestralUIProvider config={config}>
      <LinearGradient
        data-testid="grad"
        colors={[first, 'blue']}
        locations={[0.2, 0.7]}
      />
    </ThestralUIProvider>
  )
  const view = render(scene('red'))
  const fill = view.getByTestId('grad').firstElementChild as HTMLElement
  const before = fill.className
  const red = fill.style.backgroundImage
  expect(fill.style.backgroundImage).toContain('20%')
  view.rerender(scene('green'))
  expect(fill.className).toBe(before)
  expect(fill.style.backgroundImage).not.toBe(red)
  expect(fill.style.backgroundImage).toContain('70%')
  view.rerender(scene(''))
  expect(error).toHaveBeenCalledWith(expect.stringContaining('invalid color'))
  expect(fill.style.backgroundImage).toContain('linear-gradient')
  expect(fill.style.backgroundImage).not.toContain('20%')
  expect(fill.style.backgroundImage).not.toContain('70%')
})
test('a recycled drawn button closes the menu before showing a new record', () => {
  const scene = (id: string) => (
    <ThestralUIProvider config={config}>
      <GlassButton
        id={id}
        title="Actions"
        menu={[{ id: 'delete', title: 'Delete ' + id, onPress: vi.fn() }]}
      />
    </ThestralUIProvider>
  )
  const view = render(scene('a'))
  const trigger = () => view.getByRole('button', { name: 'Actions' })
  fireEvent.click(trigger())
  expect(trigger().getAttribute('aria-expanded')).toBe('true')
  view.rerender(scene('b'))
  expect(trigger().getAttribute('aria-expanded')).toBe('false')
  expect(view.queryByText('Delete b')).toBeNull()
})
