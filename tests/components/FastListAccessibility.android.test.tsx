import { expect, test, vi } from 'vitest'
import {
  mountMeasuredTabStrip,
  verifyAndroidRailSupplements,
  verifyFixedRailReadingEdge,
  verifyGrowingRowContainer,
  verifyInitialRailHeight,
  verifyPageHeight,
  verifyCallerRailPosition,
  verifyMeasuredPager,
  verifyMirroredPagerReflow,
  verifyReaderRailHeight,
  verifyReaderScrollWindow,
  verifySnappingRailStart,
} from './FastListAccessibility.native.test'
import { LegendList } from '@legendapp/list/react-native'
import * as renderList from '../../packages/integrations/rendering/legend-list/src/list.native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { AccessibilityInfo, Text, View } from 'react-native'
import { createRef } from 'react'
import { act, create } from 'react-test-renderer'
import { FastList } from '@thestralui/private-ui/fast-list'
import type { FastListProps } from '@thestralui/private-ui/fast-list'
import type { FastListRef } from '../../packages/ui/src/components/layout/fast-list/fast-list.types'

test.each([false, true])(
  'places short intrinsic Android chips on the reading edge with reader enabled = %s',
  async (enabled) => {
    const reader = vi
      .spyOn(AccessibilityInfo, 'isScreenReaderEnabled')
      .mockResolvedValue(enabled)
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    const chips = (props: Partial<FastListProps<string>> = {}) => (
      <ThestralUIProvider config={config} defaultTheme="light">
        <FastList
          renderList={renderList}
          horizontal
          dir="rtl"
          data={['Similar', 'Nearby']}
          estimatedItemSize={96}
          style={{ width: 380, height: 48 }}
          renderItem={({ item }) => <Text>{item}</Text>}
          {...props}
        />
      </ThestralUIProvider>
    )
    let tree!: ReturnType<typeof create>
    const content = () => {
      const scroll = tree.root.find((node) => String(node.type) === 'ScrollView')
      return Object.assign({}, ...scroll.props.contentContainerStyle.flat(Infinity))
    }
    const update = (options?: Partial<FastListProps<string>>) =>
      act(async () => tree.update(chips(options)))
    try {
      await act(async () => {
        tree = create(chips())
      })
      const list = () => tree.root.findByType(LegendList).props
      expect(list().recycleItems).toBe(!enabled)
      expect(list().style.direction).toBe('ltr')
      expect(content()).toMatchObject({ flexGrow: 1, justifyContent: 'flex-end' })
      await update({ dir: 'ltr' })
      expect(content().justifyContent).toBeUndefined()
      await update()
      expect(content().justifyContent).toBe('flex-end')

      for (const options of [
        { getFixedItemSize: () => 96 },
        { initialScrollIndex: 0 },
        { initialScrollOffset: 0 },
        { initialScrollAtEnd: true },
        { onLoad: vi.fn() },
        { snapToIndices: [0, 1] },
        { snapToInterval: 96 },
        { ListHeaderComponent: <View /> },
        { ListFooterComponent: <View /> },
      ]) {
        await update(options)
        expect(content().justifyContent).not.toBe('flex-end')
      }
    } finally {
      await act(async () => tree?.unmount())
      reader.mockRestore()
    }
  }
)

test(
  'places unequal rail supplements at the reading edges of mirrored Android lists',
  verifyAndroidRailSupplements
)

test('a short fixed Android rail anchors its cell layer at the reading edge without a scroll range', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const cards = (options: Partial<FastListProps<string>> = {}) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <FastList
        renderList={renderList}
        horizontal
        dir="rtl"
        data={['first', 'second', 'third']}
        getFixedItemSize={() => 238}
        style={{ width: 1016 }}
        renderItem={({ item }) => <Text>{item}</Text>}
        {...options}
      />
    </ThestralUIProvider>
  )
  let tree!: ReturnType<typeof create>
  const content = () => {
    const scroll = tree.root.find((node) => String(node.type) === 'ScrollView')
    return Object.assign({}, ...scroll.props.contentContainerStyle.flat(Infinity))
  }
  try {
    await act(async () => {
      tree = create(cards())
    })
    expect(tree.root.findByType(LegendList).props.style.direction).toBe('ltr')
    expect(content()).toMatchObject({ flexDirection: 'row-reverse', flexGrow: 1 })
    const update = (props?: Partial<FastListProps<string>>) =>
      act(async () => tree.update(cards(props)))
    for (const props of [
      { dir: 'ltr' as const },
      { snapToInterval: 238 },
      { initialScrollIndex: 0 },
      { onLoad: vi.fn() },
    ]) {
      await update(props)
      expect(content().flexDirection).not.toBe('row-reverse')
    }
    await update()
    expect(content()).toMatchObject({ flexDirection: 'row-reverse', flexGrow: 1 })
  } finally {
    await act(async () => tree?.unmount())
  }
})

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
  'retains a populated Android rail height while the reader swaps its recycler',
  verifyReaderRailHeight
)

test(
  'replaces a loading placeholder at the native row height before the first layout event',
  verifyInitialRailHeight
)

test.each(['ltr', 'rtl'] as const)(
  'sizes a full-width %s pager to the selected cell after reflow and selection changes',
  verifyPageHeight
)

test(
  'starts mirrored pages at the logical first cell and retains caller positioning',
  verifySnappingRailStart
)

test.each([
  ['ltr', 7, 1],
  ['rtl', 7, 1],
  ['rtl', 1002, 500],
  ['rtl', 1002, 1000],
] as const)(
  'shows a measured %s pager of %d items at page %d before the first frame',
  verifyMeasuredPager
)

test.each([
  [7, 1],
  [1002, 500],
] as const)(
  'recovers an indexed Android RTL pager of %d items when native layout drops page %d',
  (count, index) => verifyMeasuredPager('rtl', count, index, true)
)

test('rechecks an Android RTL pager when layout clears its provisional offset', () =>
  verifyMeasuredPager('rtl', 7, 1, 'provisional'))

test.each(['layout', 'drag', 'page', 'keyboard', 'dropped'] as const)(
  'preserves the current position of a wide RTL reader pager through late %s changes',
  verifyMirroredPagerReflow
)

test('recovers the first real film when Android drops an LTR loop entry command', () =>
  verifyMeasuredPager('ltr', 7, 1, 'provisional'))

test('a selected RTL tab reveals its clipped end without reclaiming a later manual scroll', async () => {
  const strip = await mountMeasuredTabStrip([96, 88, 48, 108, 132, 84], 8)
  await vi.waitFor(() => expect(strip.firstLeft()).toBe(40))
  const start = strip.offsets.at(-1)!
  await strip.select(1)
  await vi.waitFor(() => expect(strip.offsets.at(-1)).toBe(start - 48))
  await strip.dragTo(0)
  strip.offsets.length = 0
  await strip.select(1)
  expect(strip.offsets).toEqual([])
  await strip.select(0)
  await vi.waitFor(() => expect(strip.firstVisible()).toBe(0))
})

test('a measured Android tab group aligns from the logical start only when its selection or offset changes', async () => {
  const strip = await mountMeasuredTabStrip([68, 68, 68, 68, 68, 68], 8)
  const start = strip.width - strip.viewportWidth
  await strip.select(3, 140)
  await vi.waitFor(() => expect(strip.offsets.at(-1)).toBe(start - 140))
  await strip.dragTo(0)
  strip.offsets.length = 0
  await strip.select(3, 140)
  expect(strip.offsets).toEqual([])
  await strip.select(3, 138)
  await vi.waitFor(() => expect(strip.offsets.at(-1)).toBe(start - 138))
  await strip.select(0, 0)
  await vi.waitFor(() => expect(strip.offsets.at(-1)).toBe(start))
})

test.each(['ltr', 'rtl'] as const)(
  'keeps Android %s rail actions available in a bounded reader window',
  verifyReaderScrollWindow
)

test('resizing a mirrored strip restores the selected tab without fighting an ordinary drag', async () => {
  const strip = await mountMeasuredTabStrip([60, 64, 48, 108, 132, 84], 8)
  await strip.select(1)
  await strip.dragTo(0)
  strip.offsets.length = 0
  await strip.resize(strip.viewportWidth)
  expect(strip.offsets).toEqual([])
  await strip.resize(300)
  await vi.waitFor(() => expect(strip.offsets.at(-1)).toBe(strip.width - 300))
  await strip.resize(strip.viewportWidth)
  await vi.waitFor(() =>
    expect(strip.offsets.at(-1)).toBe(strip.width - strip.viewportWidth)
  )
  expect(strip.firstLeft()).toBe(strip.viewportWidth - 8 - 60)
  await strip.dragTo(0)
  strip.offsets.length = 0
  await strip.measureContent()
  expect(strip.offsets).toEqual([])
})

test('Android uses the physical end after a mirrored tab viewport shrinks', async () => {
  const strip = await mountMeasuredTabStrip([60, 64, 48, 108, 132, 84], 8)
  await strip.select(1)
  await strip.resize(300)
  const previous = strip.nativeEnds()
  await strip.resize(strip.viewportWidth)
  await vi.waitFor(() => expect(strip.nativeEnds()).toBeGreaterThan(previous))
  expect(strip.maintainsAnchor()).toBe(false)
  expect(strip.firstLeft()).toBe(strip.viewportWidth - 8 - 60)
})

test('uses the final native content width for an RTL tab group after rotation', async () => {
  const strip = await mountMeasuredTabStrip([68, 68, 68, 68, 68, 68], 8)
  await strip.select(3, 140)
  await strip.measureContent()
  await strip.measureContent(strip.width + 80)
  await vi.waitFor(() =>
    expect(strip.offsets.at(-1)).toBe(strip.width + 80 - strip.viewportWidth - 140)
  )
  await strip.dragTo(0)
  strip.offsets.length = 0
  await strip.measureContent(strip.width + 80)
  expect(strip.offsets).toEqual([])
})

test('mirrored tab restoration rounds the complete offset once on a fractional-density display', async () => {
  const strip = await mountMeasuredTabStrip([68, 68, 68, 68, 68, 68], 8)
  await strip.select(3, 140)
  await strip.measureContent()
  // During rotation the content reports a physical width rounded down
  // by half a pixel while the stored page offset retains its fraction.
  await strip.measureContent(strip.width - 0.5 / 2.625)
  await vi.waitFor(() =>
    expect(strip.offsets.at(-1)).toBeCloseTo(strip.width - strip.viewportWidth - 140)
  )
  await strip.measureContent(strip.width - 80)
  await vi.waitFor(() =>
    expect(strip.offsets.at(-1)).toBeCloseTo(strip.width - 80 - strip.viewportWidth - 140)
  )
})

test.each(['initial', 'request', 'drag', 'next'] as const)(
  'keeps RTL indexed offers at their logical first page after a dropped Android layout (%s)',
  async (step) => {
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    const ref = createRef<FastListRef>()
    const width = 650
    let left = 0
    const move = vi.fn(({ x }: { x: number }) => {
      left = x
    })
    let mounted: ReturnType<typeof create> | undefined
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
    const settle = () =>
      act(async () => {
        for (let i = 0; i < 8; i++) vi.advanceTimersToNextFrame()
      })
    try {
      await act(async () => {
        mounted = create(
          <ThestralUIProvider config={config} defaultTheme="light">
            <FastList
              renderList={renderList}
              horizontal
              dir="rtl"
              ref={ref}
              data={['first', 'second']}
              snapToIndices={[0, 1]}
              getFixedItemSize={() => width}
              renderItem={({ item }) => <Text>{item}</Text>}
            />
          </ThestralUIProvider>,
          {
            createNodeMock: ({ type }) =>
              type === 'ScrollView'
                ? {
                    measure: (report: (...dims: number[]) => void) =>
                      report(0, 0, width, 48, 0, 0),
                    get scrollLeft() {
                      return left
                    },
                    scrollTo: move,
                    scrollToEnd: () => {
                      left = width
                    },
                  }
                : null,
          }
        )
      })
      const recycler = mounted!.root.findByType(LegendList)
      expect(recycler.props.initialScrollIndex).toBe(0)
      await act(async () => {
        if (step === 'request') {
          void ref.current!.scrollToIndex({ index: 0, viewPosition: 0, animated: false })
        }
        recycler.props.onLoad({ elapsedTimeInMs: 20 })
      })
      await settle()
      expect(left).toBe(width)
      if (step === 'drag') {
        recycler.props.onScrollBeginDrag({
          nativeEvent: { contentOffset: { x: width, y: 0 } },
        })
      } else if (step === 'next') {
        await act(async () => {
          void ref.current!.scrollToIndex({ index: 1, animated: false })
        })
        await settle()
      }
      // Fabric rebuilds the horizontal viewport as enlarged offer copy wraps.
      left = 0
      move.mockClear()
      await act(async () =>
        recycler.props.onLayout({
          nativeEvent: { layout: { width, height: 302, x: 0, y: 0 } },
        })
      )
      await settle()
      expect(left).toBe(step === 'drag' || step === 'next' ? 0 : width)
    } finally {
      await act(async () => mounted?.unmount())
      vi.useRealTimers()
    }
  }
)

test('keeps a bounded Android reader page mounted through touch passthrough', async () => {
  const reader = vi
    .spyOn(AccessibilityInfo, 'isScreenReaderEnabled')
    .mockResolvedValue(false)
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const entries = ['short', 'another', 'tall']
  const scene = (size: number) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <FastList
        renderList={renderList}
        horizontal
        dir="rtl"
        data={entries}
        accessibilityScrollMode={{ pageSize: size }}
        getFixedItemSize={() => 216}
        renderItem={({ item }) => <Text testID={item}>{item}</Text>}
      />
    </ThestralUIProvider>
  )
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(scene(3))
    })
    const mounted = tree
    const rail = () => mounted.root.findByType(LegendList)
    expect(rail().props.alwaysRender).toEqual({ top: 3 })
    expect(rail().props.recycleItems).toBe(false)
    const host = rail()
    await act(async () => mounted.update(scene(4)))
    expect(rail()).toBe(host)
    for (const limit of [2, 0, -1, 3.5, Infinity]) {
      await act(async () => mounted.update(scene(limit)))
      expect(rail().props.alwaysRender).toBeUndefined()
      expect(rail().props.recycleItems).toBe(true)
    }
  } finally {
    reader.mockRestore()
    if (tree) await act(async () => tree.unmount())
  }
})
