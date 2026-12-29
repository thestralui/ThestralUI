import { cleanup, render } from '@testing-library/react'
import { Activity } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { useStackedZIndex, ZIndexStackContext } from 'thestralui/unstyled'
import type { ZIndicesByContext as Registry } from '@thestralui/ui/behaviors/layering/z-index/scopedZIndices'

// Observe the same registry instance as the installed useStackedZIndex hook.
const { ZIndicesByContext } = await vi.importActual<{
  ZIndicesByContext: typeof Registry
}>('../../packages/ui/dist/esm/behaviors/layering/z-index/scopedZIndices.mjs')

afterEach(cleanup)

function Layer({ level, fixed }: { level: number; fixed?: number }) {
  return (
    <ZIndexStackContext.Provider value={level}>
      <Position fixed={fixed} />
    </ZIndexStackContext.Provider>
  )
}

function Position({ fixed }: { fixed?: number }) {
  return (
    <span data-testid="position">
      {useStackedZIndex({ stackZIndex: true, zIndex: fixed })}
    </span>
  )
}

test('a fixed value moves its registration when the portal changes stacking depth', () => {
  const holder = render(<Layer level={1} fixed={6000} />)
  holder.rerender(<Layer level={2} fixed={6000} />)
  const sibling = render(<Layer level={1} />)
  expect(sibling.container.textContent).toBe('5001')
})

test('hidden prerenders and 50 mounting and departing levels leave no empty layer records', () => {
  const initial = Object.keys(ZIndicesByContext).length
  for (let i = 0; i < 50; i++) {
    const route = (visible: boolean) => (
      <Activity mode={visible ? 'visible' : 'hidden'}>
        <Layer level={i + 10} />
      </Activity>
    )
    const screen = render(route(false))
    expect(Object.keys(ZIndicesByContext)).toHaveLength(initial)
    screen.rerender(route(true))
    expect(Object.keys(ZIndicesByContext)).toHaveLength(initial + 1)
    screen.rerender(route(false))
    expect(Object.keys(ZIndicesByContext)).toHaveLength(initial)
    screen.rerender(route(true))
    screen.unmount()
    expect(Object.keys(ZIndicesByContext)).toHaveLength(initial)
  }
})
