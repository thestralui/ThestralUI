import { expect, test, vi } from 'vitest'
import {
  mountMeasuredTabStrip,
  verifyFixedRailReadingEdge,
  verifyGrowingRowContainer,
  verifyCallerRailPosition,
  verifySnappingRailStart,
} from './FastListAccessibility.native.test'

test.each([96, 192])(
  'aligns a %d-wide first RTL tab after measuring different widths and preserves a drag',
  async (firstWidth) => {
    const inset = 8
    const strip = await mountMeasuredTabStrip([firstWidth, 72, 48, 108, 132, 84], inset)
    const fits = firstWidth <= strip.viewportWidth
    const rightGap = fits ? inset : 0
    await vi.waitFor(() =>
      expect(strip.offsets.at(-1)).toBe(
        strip.width - strip.viewportWidth - (fits ? 0 : inset)
      )
    )
    const left = strip.firstLeft()
    expect(Math.max(left, 0) + Math.min(firstWidth, strip.viewportWidth)).toBe(
      strip.viewportWidth - rightGap
    )
    expect(left + firstWidth).toBe(strip.viewportWidth - rightGap)
    expect(strip.firstVisible()).toBe(0)

    await strip.dragTo(0)
    const dragged = strip.firstVisible()
    expect(dragged).toBeGreaterThan(0)
    strip.offsets.length = 0
    await strip.measureContent()
    expect(strip.firstVisible()).toBe(dragged)
    expect(strip.offsets).toEqual([])
  }
)

test('an Android drag during initial layout owns the strip before its header adjustment', async () => {
  const touch = vi.fn((beginDrag: () => void) => beginDrag())
  const inset = 8
  const strip = await mountMeasuredTabStrip([96, 72, 48, 108, 132, 84], inset, {
    onLoad: touch,
  })
  expect(touch).toHaveBeenCalledOnce()
  await strip.dragTo(0)
  await strip.measureContent()
  expect(strip.firstVisible()).toBeGreaterThan(0)
  expect(strip.offsets).not.toContain(strip.width - strip.viewportWidth)
})

test('a populated Android RTL strip includes its leading header after an empty first layout', async () => {
  const strip = await mountMeasuredTabStrip([96, 72, 48, 108, 132, 84], 8, {
    initiallyEmpty: true,
  })
  await vi.waitFor(() =>
    expect(strip.offsets.at(-1)).toBe(strip.width - strip.viewportWidth)
  )
  expect(strip.firstLeft() + 96).toBe(strip.viewportWidth - 8)
})

test(
  'opens a locally mirrored fixed rail at its physical reading edge until the first drag',
  verifyFixedRailReadingEdge
)

test(
  'leaves explicit rail positions, callback-driven carousels and snapping clients in control',
  verifyCallerRailPosition
)

test(
  'keeps a recycled action inside its native container when its text grows',
  verifyGrowingRowContainer
)

test(
  'starts mirrored pages at the logical first cell and retains caller positioning',
  verifySnappingRailStart
)
