import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { expect, test } from 'vitest'
import { ChoiceInput } from '../../../system-ui/choiceInput'

test('the validation input stays over its control across layout zoom and resize', () => {
  const container = document.createElement('div')
  const control = document.createElement('button')
  const root = createRoot(container)
  let zoom = 1
  let left = 257
  control.getBoundingClientRect = () =>
    new DOMRect(left * zoom, 90 * zoom, 42 * zoom, 22 * zoom)
  try {
    flushSync(() => {
      root.render(
        <ChoiceInput
          type="checkbox"
          checked
          control={control}
          activation={{ current: false }}
        />
      )
    })
    const input = container.querySelector('input')!
    // jsdom has no layout. CSS positions are unzoomed, and DOMRects are zoomed.
    Object.defineProperty(input, 'currentCSSZoom', { get: () => zoom })
    input.getBoundingClientRect = () =>
      new DOMRect(
        parseFloat(input.style.left) * zoom,
        parseFloat(input.style.top) * zoom,
        parseFloat(input.style.width) * zoom,
        parseFloat(input.style.height) * zoom
      )
    for (zoom of [1, 2, 4, 4, 1]) {
      left -= 16
      window.dispatchEvent(new Event('resize'))
      expect(input.getBoundingClientRect().toJSON()).toEqual(
        control.getBoundingClientRect().toJSON()
      )
    }
  } finally {
    flushSync(() => root.unmount())
  }
})
