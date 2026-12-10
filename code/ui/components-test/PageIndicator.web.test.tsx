import '@testing-library/jest-dom'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { PageIndicator } from '@thestralui/glass/native'
import { fireEvent, render } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
test('a large RTL carousel has one keyboard stop, five visible pages and localized values', () => {
  const change = vi.fn()
  const scene = (count: number, page: number) => (
    <ThestralUIProvider config={config} defaultTheme="dark">
      <PageIndicator
        count={count}
        page={page}
        direction="rtl"
        onPageChange={change}
        accessibilityLabel="Photos"
        valueText={`Photo ${page + 1} of ${count}`}
      />
    </ThestralUIProvider>
  )
  const { getByRole, queryByRole, rerender } = render(scene(1000, 333))
  const slider = getByRole('slider', { name: 'Photos' })
  expect(slider).toHaveAttribute('aria-valuenow', '334')
  expect(slider).toHaveAttribute('aria-valuetext', 'Photo 334 of 1000')
  expect(slider).toHaveAttribute('tabindex', '0')
  expect(slider.querySelectorAll('button, [role="button"], [tabindex]')).toHaveLength(0)
  const dots = slider.querySelectorAll('[data-page-index]')
  expect(dots).toHaveLength(5)
  fireEvent.click(dots[0])
  expect(change).toHaveBeenLastCalledWith(331)
  fireEvent.keyDown(slider, { key: 'ArrowRight' })
  expect(change).toHaveBeenLastCalledWith(332)
  fireEvent.keyDown(slider, { key: 'End' })
  expect(change).toHaveBeenLastCalledWith(999)
  rerender(scene(1000, 999))
  fireEvent.keyDown(slider, { key: 'ArrowLeft' })
  expect(change).toHaveBeenCalledTimes(3)
  fireEvent.click(slider.querySelectorAll('[data-page-index]')[0])
  expect(change).toHaveBeenLastCalledWith(995)
  fireEvent.keyDown(slider, { key: 'Home' })
  expect(change).toHaveBeenLastCalledWith(0)
  rerender(scene(0, 0))
  expect(queryByRole('slider')).toBeNull()
  rerender(scene(1, 0))
  expect(queryByRole('slider')).toBeNull()
})

test('horizontal scrubbing keeps its original page when the five visible dots move', () => {
  const change = vi.fn()
  const scene = (page: number) => (
    <ThestralUIProvider config={config}>
      <PageIndicator
        count={30}
        page={page}
        onPageChange={change}
        accessibilityLabel="Pages"
      />
    </ThestralUIProvider>
  )
  const screen = render(scene(12))
  const slider = screen.getByRole('slider', { name: 'Pages' })
  vi.spyOn(slider, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 0, 94, 44))
  const set = vi.fn()
  Object.assign(slider, { hasPointerCapture: () => false, setPointerCapture: set })
  const pointer = { pointerId: 4, button: 0, buttons: 1, isPrimary: true }
  fireEvent.pointerDown(slider, { ...pointer, clientX: 67 })
  fireEvent.pointerMove(slider, { ...pointer, clientX: 84 })
  expect(change).toHaveBeenLastCalledWith(13)
  screen.rerender(scene(13))
  fireEvent.pointerMove(slider, { ...pointer, clientX: 99 })
  expect(change).toHaveBeenLastCalledWith(14)
  expect(set).toHaveBeenCalledWith(4)
  fireEvent.pointerCancel(slider, pointer)
  fireEvent.pointerMove(slider, { ...pointer, clientX: 120 })
  expect(change).toHaveBeenCalledTimes(2)
})
