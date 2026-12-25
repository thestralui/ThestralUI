import { PortalProvider } from '@thestralui/portal'
import { StackZIndexRoot, useStackedZIndex } from '@thestralui/z-index-stack'
import { act, cleanup, render } from '@testing-library/react'
import { Activity } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function Overlay({ offset = true }: { offset?: number | true }) {
  const zIndex = useStackedZIndex({ stackZIndex: offset })
  return <div data-testid="layer" style={{ zIndex }} />
}

function layers(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>('[data-testid="layer"]'),
    (layer) => Number(layer.style.zIndex)
  )
}

test('StackZIndexRoot isolates sibling overlays from a second root', () => {
  const view = render(
    <>
      <StackZIndexRoot>
        <Overlay />
        <Overlay />
      </StackZIndexRoot>
      <StackZIndexRoot>
        <Overlay />
      </StackZIndexRoot>
    </>
  )
  expect(layers(view.container)).toEqual([5001, 5002, 5001])
})

test('independent portal roots start at the same rank', () => {
  const root = () =>
    render(
      <PortalProvider>
        <Overlay />
      </PortalProvider>
    )
  const a = root()
  const b = root()
  expect(layers(a.container)).toEqual([5001])
  expect(layers(b.container)).toEqual([5001])
})

test('changing an offset retains the original slot below later siblings', () => {
  const first = render(<Overlay offset={3} />)
  const second = render(<Overlay />)
  expect(layers(first.container)).toEqual([5004])
  expect(layers(second.container)).toEqual([5005])
  first.rerender(<Overlay offset={1} />)
  expect(layers(first.container)).toEqual([5002])
  expect(layers(second.container)).toEqual([5005])
})

test('mounting a growing layer does not enumerate the live ranks on every allocation', () => {
  const values = vi.spyOn(Map.prototype, 'values')
  const views = Array.from({ length: 50 }, () => render(<Overlay />))
  const scans = values.mock.contexts.filter(
    (map) => map instanceof Map && map.size === views.length
  )
  expect(scans).toHaveLength(0)
  expect(layers(views.at(-1)!.container)).toEqual([5050])
})

test('staggered hydration starts at the server rank then acquires a live slot', async () => {
  const container = document.createElement('div')
  container.innerHTML = renderToString(<Overlay />)
  const first = render(<Overlay />)
  expect(layers(first.container)).toEqual([5001])
  expect(layers(container)).toEqual([5001])
  const errors = vi.spyOn(console, 'error')
  let root: ReturnType<typeof hydrateRoot>
  await act(async () => {
    root = hydrateRoot(container, <Overlay />)
  })
  try {
    expect(errors).not.toHaveBeenCalled()
    expect(layers(container)).toEqual([5002])
  } finally {
    act(() => root.unmount())
  }
})

test('restoring Activity takes a fresh slot when its previous rank was reused', () => {
  const route = (visible: boolean) => (
    <Activity mode={visible ? 'visible' : 'hidden'}>
      <Overlay />
    </Activity>
  )
  const first = render(route(true))
  expect(layers(first.container)).toEqual([5001])
  first.rerender(route(false))
  const second = render(<Overlay />)
  expect(layers(second.container)).toEqual([5001])
  first.rerender(route(true))
  expect(layers(first.container)).toEqual([5002])
})
