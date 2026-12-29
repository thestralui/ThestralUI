import * as renderList from '../../packages/integrations/rendering/legend-list/src/list.native'
import { LegendList, type LegendListRef } from '@legendapp/list/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { DirectionProvider } from 'thestralui/hooks'
import { Activity, Profiler, createRef, useId } from 'react'
import {
  AccessibilityInfo,
  I18nManager,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { FastList } from '@thestralui/private-ui/fast-list'
import type { FastListProps } from '@thestralui/private-ui/fast-list'

const { reader, viewport } = vi.hoisted(() => {
  vi.stubGlobal('nativeFabricUIManager', {})
  return {
    reader: { enabled: false, listeners: new Set<(enabled: boolean) => void>() },
    viewport: { width: 144, height: 60 },
  }
})

vi.mock('react-native', async (load) => {
  const rn = await load<typeof import('react-native')>()
  return {
    ...rn,
    unstable_batchedUpdates: (update: () => void) => update(),
    RefreshControl: 'RefreshControl',
    Platform: { ...rn.Platform, OS: process.env.TEST_NATIVE_PLATFORM || 'ios' },
    I18nManager: { ...rn.I18nManager, isRTL: true },
    Dimensions: {
      ...rn.Dimensions,
      get: () => ({ ...viewport, scale: 2, fontScale: 1 }),
    },
    Animated: {
      ...rn.Animated,
      View: rn.View,
      ScrollView: rn.ScrollView,
      Value: class {
        constructor(public value: number) {}
        setValue(value: number) {
          this.value = value
        }
      },
    },
    StyleSheet: {
      ...rn.StyleSheet,
      flatten: (style: unknown) => Object.assign({}, ...[style].flat(Infinity)),
    },
    AccessibilityInfo: {
      ...rn.AccessibilityInfo,
      isScreenReaderEnabled: () => Promise.resolve(reader.enabled),
      addEventListener: (event: string, listener: (enabled: boolean) => void) => {
        if (event === 'screenReaderChanged') reader.listeners.add(listener)
        return { remove: () => reader.listeners.delete(listener) }
      },
    },
  }
})

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const items = Array.from({ length: 48 }, (_, index) => `Row ${index + 1}`)
const itemWidth = 72
const press = vi.fn()
let tree: TestRenderer.ReactTestRenderer

function Separator({ leadingItem }: { leadingItem: string }) {
  return <View accessible={false} testID={`separator-${leadingItem}`} />
}

function Row({ item }: { item: string }) {
  const instance = useId()
  return (
    <View accessible={false} style={{ width: itemWidth }}>
      <Text accessible accessibilityLabel={item} testID={instance}>
        {item}
      </Text>
      <Pressable
        accessible
        accessibilityRole="button"
        accessibilityLabel={`Open ${item}`}
        onPress={() => press(item)}
      />
    </View>
  )
}

function contents(
  data: string[],
  layout: {
    horizontal?: boolean
    accessibilityPageIndex?: number
    accessibilityScrollMode?: FastListProps<string>['accessibilityScrollMode']
    dir?: 'ltr' | 'rtl'
    onScrollBeginDrag?: () => void
    role?: 'tablist'
    decelerationRate?: FastListProps<string>['decelerationRate']
    ref?: FastListProps<string>['ref']
  } = {
    horizontal: true,
    dir: 'rtl',
  },
  size = viewport
) {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <FastList
        renderList={renderList}
        data={data}
        {...layout}
        style={size}
        estimatedItemSize={itemWidth}
        getFixedItemSize={() => itemWidth}
        keyExtractor={(item) => item}
        ItemSeparatorComponent={Separator}
        renderItem={({ item }) => <Row item={item} />}
      />
    </ThestralUIProvider>
  )
}

function accessibleHosts() {
  const hosts: TestRenderer.ReactTestRendererJSON[] = []
  function visit(node: TestRenderer.ReactTestRendererJSON | string | null) {
    if (!node || typeof node === 'string') return
    const { props } = node
    const style = Object.assign({}, ...[props.style].flat(Infinity))
    if (
      props.accessibilityElementsHidden ||
      props['aria-hidden'] ||
      props.importantForAccessibility === 'no-hide-descendants' ||
      style.opacity === 0 ||
      style.display === 'none'
    )
      return
    if (props.accessible === true) {
      hosts.push(node)
      return
    }
    node.children?.forEach(visit)
  }
  const root = tree.toJSON()
  if (Array.isArray(root)) root.forEach(visit)
  else visit(root)
  return hosts
}

function cellPositions(axis: 'left' | 'top' = 'left') {
  return tree.root
    .findAll((node) => String(node.type) === 'Text')
    .map((label) => {
      for (let node = label.parent; node; node = node.parent) {
        if (String(node.type) !== 'View') continue
        const style = Object.assign({}, ...[node.props.style].flat(Infinity))
        if (style.position === 'absolute') return style[axis]
      }
      throw new Error(`Missing cell for ${label.props.accessibilityLabel}`)
    })
}

function labels() {
  return accessibleHosts().map((host) => host.props.accessibilityLabel)
}

function scrollView() {
  return tree.root.find((node) => String(node.type) === 'ScrollView')
}

function layout(size = viewport) {
  scrollView().props.onLayout?.({ nativeEvent: { layout: { x: 0, y: 0, ...size } } })
}

function nextFrame() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve())
  })
}

async function setReader(enabled: boolean) {
  await act(async () => {
    reader.enabled = enabled
    reader.listeners.forEach((listener) => listener(enabled))
  })
}

afterEach(async () => {
  await setReader(false)
  await act(async () => tree?.unmount())
  reader.listeners.clear()
  press.mockClear()
})

test('defers iOS horizontal footer anchoring until the initial cells have loaded', async () => {
  const onLoad = vi.fn()
  const layout = {
    horizontal: true,
    dir: 'ltr' as const,
    ListFooterComponent: () => <View />,
    onLoad,
  }
  const anchor = { minIndexForVisible: 0 }
  const rendered = () => tree.root.findByType(LegendList).props
  const update = (next: React.ReactElement) => act(async () => tree.update(next))
  await act(async () => {
    tree = TestRenderer.create(contents(items, layout))
  })
  expect(scrollView().props.maintainVisibleContentPosition).toEqual(
    Platform.OS === 'ios' ? undefined : anchor
  )
  await act(async () => rendered().onLoad({ elapsedTimeInMs: 8 }))
  expect(onLoad).toHaveBeenCalledWith({ elapsedTimeInMs: 8 })
  expect(scrollView().props.maintainVisibleContentPosition).toEqual(anchor)
  await update(contents(['New', ...items], layout))
  expect(scrollView().props.maintainVisibleContentPosition).toEqual(anchor)
  for (const position of [
    { initialScrollIndex: 1 },
    { initialScrollOffset: 40 },
    { initialScrollAtEnd: true },
  ]) {
    await update(contents(items, { ...layout, dir: 'rtl', ...position }))
    expect(rendered()).toMatchObject(position)
    expect(scrollView().props.maintainVisibleContentPosition).toEqual(anchor)
  }
})

test('aligns a short mirrored tab strip to its reading edge inside the scroll viewport', async () => {
  const short = items.slice(0, 2)
  const size = { ...viewport, width: itemWidth * 5 }
  const strip = (dir: 'rtl' | 'ltr', role?: 'tablist') =>
    contents(short, { horizontal: true, role, dir }, size)
  await act(async () => {
    tree = TestRenderer.create(strip('rtl', 'tablist'))
  })
  const style = () =>
    Object.assign({}, ...scrollView().props.contentContainerStyle.flat(Infinity))
  expect(style()).toMatchObject({ flexGrow: 1, justifyContent: 'flex-end' })
  await setReader(true)
  expect(style()).toMatchObject({ flexGrow: 1, justifyContent: 'flex-end' })
  await act(async () => tree.update(strip('ltr', 'tablist')))
  expect(style().justifyContent).toBeUndefined()
  await act(async () => tree.update(strip('rtl')))
  expect(style().justifyContent).toBeUndefined()
})

export async function verifyAndroidRailSupplements() {
  const strip = (dir: 'rtl' | 'ltr', role?: 'tablist') => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <FastList
        renderList={renderList}
        horizontal
        role={role}
        dir={dir}
        data={items.slice(0, 2)}
        style={{ ...viewport, width: 360 }}
        ListHeaderComponent={<View testID="date" style={{ width: 120 }} />}
        ListFooterComponent={<View testID="gutter" style={{ width: 12 }} />}
        getFixedItemSize={() => itemWidth}
        renderItem={Row}
      />
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = TestRenderer.create(strip('rtl', 'tablist'))
  })
  const content = () =>
    Object.assign({}, ...scrollView().props.contentContainerStyle.flat(Infinity))
  const recycler = () => tree.root.findByType(LegendList).props
  // Only the outer row changes direction. The recycler already positions cells
  // from the right in a physical LTR viewport.
  expect(content()).toMatchObject({ flexDirection: 'row-reverse', flexGrow: 1 })
  expect(content().justifyContent).not.toBe('flex-end')
  expect(recycler().style.direction).toBe('ltr')
  expect(recycler().ListHeaderComponentStyle).toEqual({ direction: 'rtl' })
  expect(recycler().ListFooterComponentStyle).toEqual({ direction: 'rtl' })
  await act(async () => tree.update(strip('rtl')))
  expect(content().flexDirection).toBe('row-reverse')
  await act(async () => tree.update(strip('ltr', 'tablist')))
  expect(content().flexDirection).not.toBe('row-reverse')
  expect(recycler().ListHeaderComponentStyle).toBeUndefined()
}

test('Android horizontal tabs settle quickly for the next press and respect explicit momentum', async () => {
  if (Platform.OS !== 'android') return
  const strip = { horizontal: true, role: 'tablist' as const, dir: 'ltr' as const }
  const rate = () => tree.root.findByType(LegendList).props.decelerationRate
  await act(async () => {
    tree = TestRenderer.create(contents(items, strip))
  })
  expect(rate()).toBe('fast')
  await act(async () =>
    tree.update(contents(items, { ...strip, decelerationRate: 0.94 }))
  )
  expect(rate()).toBe(0.94)
  await act(async () => tree.update(contents(items, { ...strip, horizontal: false })))
  expect(rate()).toBeUndefined()
  await act(async () => tree.update(contents(items, { horizontal: true, dir: 'rtl' })))
  expect(rate()).toBeUndefined()
})

test('keeps the leading iOS tab visible as horizontal tabs acquire their measured widths', async () => {
  const anchored = { minIndexForVisible: 0 }
  const tablist = { role: 'tablist' as const, dir: 'ltr' as const }
  await act(async () => {
    tree = TestRenderer.create(contents(items, { ...tablist, horizontal: true }))
  })
  expect(scrollView().props.maintainVisibleContentPosition).toEqual(
    Platform.OS === 'ios' ? undefined : anchored
  )
  await act(async () => tree.update(contents(items, { ...tablist, horizontal: false })))
  expect(scrollView().props.maintainVisibleContentPosition).toEqual(anchored)
  await act(async () => tree.update(contents(items, { horizontal: true, dir: 'ltr' })))
  expect(scrollView().props.maintainVisibleContentPosition).toEqual(anchored)
})

test('keeps the authored page when an RTL pager measures its content again', async () => {
  const loaded = vi.fn()
  const pager = { horizontal: true, dir: 'rtl' as const, snapToInterval: itemWidth }
  const recycler = () => tree.root.findByType(LegendList).props
  const update = (next: React.ReactElement) => act(async () => tree.update(next))
  const onLoadPosition = { ...pager, onLoad: loaded }
  await act(async () => {
    tree = TestRenderer.create(contents(items, onLoadPosition))
  })
  await act(async () => recycler().onLoad({ elapsedTimeInMs: 15 }))
  expect(loaded).toHaveBeenCalledOnce()
  expect(recycler().onContentSizeChange).toBeUndefined()
  const positions = [
    { initialScrollIndex: { index: 1, viewOffset: 20 } },
    { initialScrollOffset: 0 },
    { initialScrollAtEnd: true },
  ]
  for (const position of positions) {
    await update(contents(items, { ...pager, ...position }))
    expect(recycler()).toMatchObject(position)
    expect(recycler().onContentSizeChange).toBeUndefined()
  }
})

test.each(['scrollToIndex', 'scrollToOffset'] as const)(
  'an explicit RTL %s keeps its position across pending and subsequent content measurements',
  async (method) => {
    const ref = createRef<LegendListRef>()
    const scrollTo = vi.fn()
    const scrollToEnd = vi.fn()
    const host = {
      scrollTo,
      scrollToEnd,
      measure: (report: (...dimensions: number[]) => void) =>
        report(0, 0, viewport.width, viewport.height, 0, 0),
    }
    const strip = contents(items, { horizontal: true, dir: 'rtl', role: 'tablist', ref })
    const scene = (mode: 'hidden' | 'visible') => <Activity mode={mode}>{strip}</Activity>
    await act(async () => {
      tree = TestRenderer.create(scene('visible'), {
        createNodeMock: ({ type }) => (type === 'ScrollView' ? host : null),
      })
    })
    await act(async () => layout())
    const content = (width: number) =>
      scrollView().props.onContentSizeChange(width, viewport.height)
    const width = itemWidth * items.length
    content(width)
    await act(nextFrame)
    expect(scrollToEnd).toHaveBeenCalledTimes(Platform.OS === 'ios' ? 1 : 0)
    scrollToEnd.mockClear()
    scrollTo.mockClear()
    content(width + 40)
    await act(async () => {
      if (method === 'scrollToIndex') {
        void ref.current!.scrollToIndex({ index: 2, animated: false })
      } else {
        void ref.current!.scrollToOffset({ offset: 2 * itemWidth, animated: false })
      }
      await nextFrame()
    })
    expect(scrollTo).toHaveBeenCalled()
    content(width + 80)
    await act(nextFrame)
    expect(scrollToEnd).not.toHaveBeenCalled()
    await act(async () => tree.update(scene('hidden')))
    await act(async () => tree.update(scene('visible')))
    content(width + 120)
    await act(nextFrame)
    expect(scrollToEnd).not.toHaveBeenCalled()
  }
)

test('starts Android RTL tabs by logical index and honors explicit scroll positions', async () => {
  const deviceRTL = I18nManager.isRTL
  Object.assign(I18nManager, { isRTL: false })
  const tabs = (overrides: Partial<FastListProps<string>> = {}) => (
    <DirectionProvider dir="rtl">
      <ThestralUIProvider config={config} defaultTheme="light">
        <FastList
          renderList={renderList}
          horizontal
          role="tablist"
          data={items}
          renderItem={({ item }) => <Text>{item}</Text>}
          {...overrides}
        />
      </ThestralUIProvider>
    </DirectionProvider>
  )
  const recycler = () => tree.root.findByType(LegendList).props
  const update = (overrides: Partial<FastListProps<string>>) =>
    act(async () => tree.update(tabs(overrides)))
  try {
    await act(async () => {
      tree = TestRenderer.create(tabs())
    })
    expect(recycler().rtl).toBe(true)
    expect(recycler().initialScrollIndex).toBe(Platform.OS === 'android' ? 0 : undefined)
    const explicit = { index: 3, viewPosition: 0.5 }
    await update({ initialScrollIndex: explicit })
    expect(recycler().initialScrollIndex).toBe(explicit)
    for (const position of [{ initialScrollOffset: 0 }, { initialScrollAtEnd: true }]) {
      await update(position)
      expect(recycler()).toMatchObject(position)
      expect(recycler().initialScrollIndex).toBeUndefined()
    }
    for (const other of [
      { horizontal: false },
      { role: undefined },
      { dir: 'ltr' },
    ] as const) {
      await update(other)
      expect(recycler().initialScrollIndex).toBeUndefined()
    }
  } finally {
    Object.assign(I18nManager, { isRTL: deviceRTL })
  }
})

export async function mountMeasuredTabStrip(
  widths: number[],
  inset: number,
  options: { onLoad?: (beginDrag: () => void) => void; initiallyEmpty?: boolean } = {}
) {
  const tabs = items.slice(0, widths.length)
  const width = widths.reduce((sum, value) => sum + value, 2 * inset)
  const offsets: number[] = []
  const event = (x: number) => ({
    nativeEvent: {
      contentOffset: { x, y: 0 },
      contentSize: { width, height: viewport.height },
      layoutMeasurement: viewport,
    },
  })
  const ref = createRef<LegendListRef>()
  let nativeEnds = 0
  let measuredWidth = viewport.width
  let extent = width
  const host = {
    get scrollWidth() {
      return extent
    },
    get scrollLeft() {
      return offsets.at(-1) ?? 0
    },
    scrollToEnd: () => {
      nativeEnds++
      host.scrollTo({ x: Math.max(0, width - measuredWidth) })
    },
    scrollTo: ({ x }: { x: number }) => {
      offsets.push(x)
      queueMicrotask(() => scrollView().props.onScroll(event(x)))
    },
    measure: (report: (...geometry: number[]) => void) =>
      report(0, 0, viewport.width, viewport.height, 0, 0),
  }
  const contents = (
    data: string[],
    selectedTabIndex?: number,
    selectedTabOffset?: number
  ) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <FastList
        renderList={renderList}
        horizontal
        role="tablist"
        selectedTabIndex={selectedTabIndex}
        selectedTabOffset={selectedTabOffset}
        dir="rtl"
        ref={ref}
        data={data}
        onLoad={() =>
          options.onLoad?.(() =>
            scrollView().props.onScrollBeginDrag(event(offsets.at(-1) ?? 0))
          )
        }
        style={viewport}
        estimatedItemSize={32}
        ItemSeparatorComponent={null}
        ListHeaderComponent={<View testID="leading" />}
        ListFooterComponent={<View testID="trailing" />}
        renderItem={({ item }) => <Text testID={item}>{item}</Text>}
      />
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = TestRenderer.create(contents(options.initiallyEmpty ? [] : tabs), {
      createNodeMock: ({ type }) => (type === 'ScrollView' ? host : null),
    })
  })
  if (options.initiallyEmpty) {
    await act(async () => layout())
    await act(nextFrame)
    await act(async () => tree.update(contents(tabs)))
    await act(nextFrame)
  }
  await act(async () => layout())
  await act(async () => {
    for (const [index, item] of [...tabs, 'leading', 'trailing'].entries()) {
      const [label] = tree.root.findAll(
        (node) => typeof node.type === 'string' && node.props.testID === item
      )
      if (!label) throw new Error(`Missing tab strip element ${item}`)
      for (let cell = label.parent; cell && cell !== scrollView(); cell = cell.parent) {
        if (String(cell.type) === 'View') {
          cell.props.onLayout?.({
            nativeEvent: {
              layout: {
                x: 0,
                y: 0,
                width: widths[index] ?? inset,
                height: viewport.height,
              },
            },
          })
        }
      }
    }
  })
  await act(nextFrame)
  const hostView = scrollView()
  const measureContent = (newWidth = width) =>
    act(async () => {
      extent = newWidth
      scrollView().props.onContentSizeChange(newWidth, viewport.height)
      await nextFrame()
    })
  await measureContent()
  return {
    offsets,
    select: (index: number, offset?: number) =>
      act(async () => {
        tree.update(contents(tabs, index, offset))
        await nextFrame()
      }),
    width,
    viewportWidth: viewport.width,
    nativeEnds: () => nativeEnds,
    maintainsAnchor: () =>
      tree.root.findByType(LegendList).props.maintainVisibleContentPosition,
    resize: (width: number) =>
      act(async () => {
        measuredWidth = width
        layout({ ...viewport, width })
        await nextFrame()
        await nextFrame()
      }),
    firstVisible: () => ref.current!.getState().start,
    firstLeft: () => {
      const labels = tree.root.findAll((node) => String(node.type) === 'Text')
      const first = labels.findIndex((label) => label.props.testID === tabs[0])
      return inset + cellPositions()[first] - offsets.at(-1)!
    },
    dragTo: (x: number) =>
      act(async () => {
        hostView.props.onScrollBeginDrag(event(offsets.at(-1) ?? 0))
        hostView.props.onScroll(event(x))
        hostView.props.onScrollEndDrag(event(x))
        await nextFrame()
      }),
    measureContent,
  }
}

export async function verifyFixedRailReadingEdge() {
  const width = items.length * itemWidth
  let extent = 0
  let offset = 0
  const scrollToEnd = vi.fn(() => {
    offset = Math.max(0, extent - viewport.width)
  })
  const scroller = {
    scrollToEnd,
    scrollTo: ({ x }: { x: number }) => {
      offset = Math.max(0, Math.min(x, extent - viewport.width))
    },
    measure: (report: (...values: number[]) => void) =>
      report(0, 0, viewport.width, viewport.height, 0, 0),
  }
  const onScrollBeginDrag = vi.fn()
  const options = { horizontal: true, dir: 'rtl' as const, onScrollBeginDrag }
  await act(async () => {
    tree = TestRenderer.create(contents([], options), {
      createNodeMock: ({ type }) => (type === 'ScrollView' ? scroller : null),
    })
  })
  await act(async () => layout())
  await act(async () => tree.update(contents(items, options)))
  await act(async () => layout())
  function measure(next: number) {
    scrollView().props.onContentSizeChange(next, viewport.height)
    extent = next
  }
  measure(width)
  await act(nextFrame)
  expect(offset).toBe(width - viewport.width)
  expect(scrollToEnd).toHaveBeenCalledWith({ animated: false })
  expect(cellPositions()[0] - offset).toBe(viewport.width - itemWidth)

  scrollToEnd.mockClear()
  offset -= itemWidth
  const drag = { nativeEvent: { contentOffset: { x: offset, y: 0 } } }
  scrollView().props.onScrollBeginDrag(drag)
  measure(width + itemWidth)
  await act(nextFrame)
  expect(onScrollBeginDrag).toHaveBeenCalledWith(drag)
  expect(scrollToEnd).not.toHaveBeenCalled()
}

export async function verifyMeasuredPager(
  dir: 'rtl' | 'ltr',
  count: number,
  index: number,
  dropFirstCommand: boolean | 'provisional' = false
) {
  const width = 412
  const page = 298
  const leading = (width - page) / 2
  const interval = page + 8
  const records = Array.from({ length: count }, (_, i) => String(i))
  const ref = createRef<LegendListRef>()
  let physicalX = dropFirstCommand === 'provisional' ? interval - leading : 0
  const scrollTo = vi.fn(({ x }: { x: number }) => {
    if (!dropFirstCommand || scrollTo.mock.calls.length > 1) physicalX = x
  })
  const scene = (mode: 'visible' | 'hidden') => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Activity mode={mode}>
        <FastList
          renderList={renderList}
          horizontal
          ref={ref}
          dir={dir}
          data={records}
          estimatedItemSize={interval}
          getFixedItemSize={(_, i) => (i === count - 1 ? page : interval)}
          snapToInterval={interval}
          initialScrollIndex={{ index, viewOffset: leading }}
          ListHeaderComponent={<View style={{ width: leading }} />}
          ListFooterComponent={<View style={{ width: leading }} />}
          renderItem={({ item }) => <Text>{item}</Text>}
        />
      </Activity>
    </ThestralUIProvider>
  )
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
  try {
    await act(async () => {
      tree = TestRenderer.create(scene('visible'), {
        createNodeMock: ({ type, props }) => {
          if (type === 'ScrollView') {
            return {
              scrollTo,
              get scrollLeft() {
                const offset = physicalX
                // On API 31 the initial contentOffset survives the first frame, then
                // the native layout clamps the uncommitted position back to zero.
                if (dropFirstCommand === 'provisional' && offset === interval - leading)
                  physicalX = 0
                return offset
              },
              measure: (report: (...dims: number[]) => void) =>
                report(0, 0, width, 44, 0, 0),
            }
          }
          if (type !== 'View') return null
          const style = Object.assign(
            {},
            ...[(props as { style?: unknown }).style].flat(Infinity)
          )
          const size = style.position === 'absolute' ? interval : leading
          return {
            offsetHeight: style.flexDirection === 'row' ? 346 : 0,
            measure: (report: (...dims: number[]) => void) =>
              report(0, 0, size, 346, 0, 0),
          }
        },
      })
    })
    const layer = () =>
      scrollView().find(
        (node) =>
          String(node.type) === 'View' &&
          node.props.style?.minHeight != null &&
          node.props.style?.opacity != null
      )
    expect(layer().props.style.opacity).toBe(1)
    expect(layer().props.pointerEvents).not.toBe('none')
    expect(ref.current!.getState().scroll).toBe(index * interval)
    const physical = dir === 'rtl' ? count - 1 - index : index
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({
      x: physical * interval,
      y: 0,
      animated: false,
    })
    const labels = tree.root.findAll((node) => String(node.type) === 'Text')
    expect(labels.map((label) => label.children[0])).toContain(String(index))
    expect(labels.length).toBeLessThan(count)
    await act(async () => {
      vi.advanceTimersToNextFrame()
      vi.advanceTimersToNextFrame()
    })
    expect(physicalX).toBe(physical * interval)
    expect(scrollTo).toHaveBeenCalledTimes(dropFirstCommand ? 2 : 1)
    await act(async () => tree.update(scene('hidden')))
    await act(async () => tree.update(scene('visible')))
    expect(scrollTo).toHaveBeenCalledTimes(dropFirstCommand ? 2 : 1)
  } finally {
    vi.useRealTimers()
  }
}

export async function verifyMirroredPagerReflow(
  interrupt: 'layout' | 'drag' | 'page' | 'keyboard' | 'dropped'
) {
  reader.enabled = true
  const width = 909
  const page = 238
  const interval = page + 8
  const leading = (width - page) / 2
  const records = Array.from({ length: 1002 }, (_, i) => String(i))
  const ref = createRef<LegendListRef>()
  let physicalX = 0
  let dropNext = false
  const scrollTo = vi.fn(({ x }: { x: number }) => {
    if (dropNext) dropNext = false
    else physicalX = x
  })
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
  const settle = () =>
    act(async () => {
      for (let i = 0; i < 6; i++) vi.advanceTimersToNextFrame()
    })
  try {
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <FastList
            renderList={renderList}
            horizontal
            ref={ref}
            dir="rtl"
            data={records}
            estimatedItemSize={interval}
            getFixedItemSize={(_, i) => (i === records.length - 1 ? page : interval)}
            snapToInterval={interval}
            accessibilityPageIndex={1}
            initialScrollIndex={{ index: 1, viewOffset: leading }}
            ListHeaderComponent={<View style={{ width: leading }} />}
            ListFooterComponent={<View style={{ width: leading }} />}
            renderItem={({ item }) => <Text>{item}</Text>}
          />
        </ThestralUIProvider>,
        {
          createNodeMock: ({ type, props }) => {
            if (type === 'ScrollView') {
              return {
                scrollTo,
                get scrollLeft() {
                  return physicalX
                },
                measure: (report: (...dims: number[]) => void) =>
                  report(0, 0, width, 44, 0, 0),
              }
            }
            if (type !== 'View') return null
            const style = Object.assign(
              {},
              ...[(props as { style?: unknown }).style].flat(Infinity)
            )
            return {
              measure: (report: (...dims: number[]) => void) =>
                report(
                  0,
                  0,
                  style.position === 'absolute' ? interval : leading,
                  44,
                  0,
                  0
                ),
            }
          },
        }
      )
    })
    await settle()
    expect(physicalX).toBe(1000 * interval)
    if (interrupt === 'drag') {
      scrollView().props.onScrollBeginDrag({
        nativeEvent: { contentOffset: { x: physicalX, y: 0 } },
      })
    } else if (interrupt === 'page') {
      await act(async () => {
        void ref.current!.scrollToOffset({ offset: interval * 2, animated: false })
      })
      await settle()
      expect(physicalX).toBe(999 * interval)
    } else if (interrupt === 'keyboard') {
      // A keyboard can reach the end without beginning a drag. The recycler
      // observes that movement, unlike a silent reset during layout.
      physicalX = 0
      await act(async () => {
        scrollView().props.onScroll({
          nativeEvent: {
            contentOffset: { x: 0, y: 0 },
            contentSize: { width: width + 1001 * interval, height: 44 },
            layoutMeasurement: { width, height: 44 },
          },
        })
      })
      await settle()
      expect(ref.current!.getState().scroll).toBe(1001 * interval)
    }
    // The first 44 dp measurement can settle before enlarged captions arrive.
    // Android then lays out the scroller again at physical zero.
    physicalX = 0
    dropNext = interrupt === 'dropped'
    scrollTo.mockClear()
    await act(async () => layout({ width, height: 2698 }))
    await settle()
    const manual = interrupt === 'drag' || interrupt === 'keyboard'
    expect(physicalX).toBe(manual ? 0 : (interrupt === 'page' ? 999 : 1000) * interval)
    expect(scrollTo).toHaveBeenCalledTimes(manual ? 0 : interrupt === 'dropped' ? 2 : 1)
  } finally {
    vi.useRealTimers()
  }
}

export async function verifySnappingRailStart() {
  const pager = (props: Partial<FastListProps<string>>) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <FastList
        renderList={renderList}
        horizontal
        dir="rtl"
        snapToInterval={viewport.width}
        data={['first', 'middle', 'last']}
        getFixedItemSize={() => viewport.width}
        renderItem={({ item }) => <Text>{item}</Text>}
        {...props}
      />
    </ThestralUIProvider>
  )
  const scrollToEnd = vi.fn()
  await act(async () => {
    tree = TestRenderer.create(pager({}), {
      createNodeMock: ({ type }) =>
        type === 'ScrollView'
          ? {
              scrollToEnd,
              scrollTo: vi.fn(),
              measure: (report: (...values: number[]) => void) =>
                report(0, 0, viewport.width, viewport.height, 0, 0),
            }
          : null,
    })
  })
  const recycler = () => tree.root.findByType(LegendList).props
  expect(recycler().initialScrollIndex).toBe(0)
  expect(recycler().onContentSizeChange).toBeUndefined()
  await act(async () => {
    recycler().onLoad({ elapsedTimeInMs: 20 })
    await nextFrame()
  })
  expect(scrollToEnd).toHaveBeenCalledExactlyOnceWith({ animated: false })
  recycler().onLoad({ elapsedTimeInMs: 45 })
  await act(nextFrame)
  expect(scrollToEnd).toHaveBeenCalledTimes(1)
  const update = (props: Partial<FastListProps<string>>) =>
    act(async () => tree.update(pager(props)))
  await update({ initialScrollIndex: 2 })
  expect(recycler().initialScrollIndex).toBe(2)
  for (const props of [
    { initialScrollOffset: 48 },
    { onLoad: vi.fn() },
    { dir: 'ltr' },
  ] as const) {
    await update(props)
    expect(recycler().initialScrollIndex).toBeUndefined()
  }
}

export async function verifyCallerRailPosition() {
  const rail = (props: Partial<FastListProps<string>>) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <FastList
        renderList={renderList}
        horizontal
        dir="rtl"
        data={items}
        getFixedItemSize={() => itemWidth}
        renderItem={({ item }) => <Text>{item}</Text>}
        {...props}
      />
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = TestRenderer.create(rail({}))
  })
  const recycler = () => tree.root.findByType(LegendList).props
  expect(recycler().onContentSizeChange).toBeTypeOf('function')
  const update = (props: Partial<FastListProps<string>>) =>
    act(async () => tree.update(rail(props)))
  for (const props of [
    { initialScrollIndex: 0 },
    { initialScrollOffset: 0 },
    { initialScrollAtEnd: true },
    { snapToInterval: itemWidth },
    { onLoad: vi.fn() },
    { getFixedItemSize: undefined },
    { role: 'tablist' },
    { horizontal: false },
    { dir: 'ltr' },
  ] as const) {
    await update(props)
    expect(recycler().onContentSizeChange).toBeUndefined()
  }
}

test.each([false, true])(
  'places the initial iOS RTL viewport at the first item (starts empty: %s)',
  async (startsEmpty) => {
    reader.enabled = true
    const scrollTo = vi.fn()
    let contentWidth = 0
    const scroller = {
      scrollTo,
      scrollToEnd: ({ animated }: { animated: boolean }) =>
        scrollTo({ animated, x: Math.max(0, contentWidth - viewport.width), y: 0 }),
      measure: (report: (...dimensions: number[]) => void) =>
        report(0, 0, viewport.width, viewport.height, 0, 0),
    }
    async function measureContent(width: number) {
      contentWidth = width
      await act(async () =>
        scrollView().props.onContentSizeChange(width, viewport.height)
      )
      // Native applies the measured content extent on the following frame.
      await act(nextFrame)
    }
    await act(async () => {
      tree = TestRenderer.create(contents(startsEmpty ? [] : items), {
        createNodeMock: ({ type }) => (type === 'ScrollView' ? scroller : null),
      })
    })
    await act(async () => layout())
    if (startsEmpty) {
      await measureContent(0)
      await act(async () => tree.update(contents(items)))
    }
    const width = items.length * itemWidth
    await measureContent(width)
    expect(scrollTo).toHaveBeenCalledWith({
      animated: false,
      x: width - viewport.width,
      y: 0,
    })
    scrollTo.mockClear()
    await act(async () => tree.update(contents([...items, 'New stop'])))
    await measureContent(width + itemWidth)
    expect(scrollTo).not.toHaveBeenCalled()
  }
)

test.each([false, true])(
  'applies the platform RTL scroll policy as content changes (starts empty: %s)',
  async (startsEmpty) => {
    reader.enabled = startsEmpty
    const scrollTo = vi.fn()
    let contentWidth = 0
    const scroller = {
      scrollTo,
      scrollToEnd: ({ animated }: { animated: boolean }) =>
        scrollTo({ animated, x: Math.max(0, contentWidth - viewport.width), y: 0 }),
      measure: (report: (...dimensions: number[]) => void) =>
        report(0, 0, viewport.width, viewport.height, 0, 0),
    }
    const onScrollBeginDrag = vi.fn()
    const options = {
      horizontal: true,
      dir: 'rtl' as const,
      role: 'tablist' as const,
      onScrollBeginDrag,
    }
    function measureContent(width: number) {
      scrollView().props.onContentSizeChange(width, viewport.height)
      // The native scroll view applies the extent after the JS event.
      contentWidth = width
    }
    await act(async () => {
      tree = TestRenderer.create(contents(startsEmpty ? [] : items, options), {
        createNodeMock: ({ type }) => (type === 'ScrollView' ? scroller : null),
      })
    })
    await act(async () => layout())
    if (startsEmpty) {
      measureContent(0)
      await act(async () => tree.update(contents(items, options)))
    }
    expect(scrollView().props.role).toBe('tablist')
    const width = items.length * itemWidth
    if (Platform.OS === 'android') {
      expect(scrollView().props.bounces).toBeUndefined()
      scrollTo.mockClear()
      measureContent(width)
      await act(nextFrame)
      expect(scrollTo).not.toHaveBeenCalled()
      const event = { nativeEvent: { contentOffset: { x: 100, y: 0 } } }
      scrollView().props.onScrollBeginDrag(event)
      expect(onScrollBeginDrag).toHaveBeenCalledWith(event)
      return
    }
    expect(scrollView().props.bounces).toBe(false)
    scrollTo.mockClear()
    measureContent(width)
    expect(scrollTo).not.toHaveBeenCalled()
    await act(nextFrame)
    expect(scrollTo).toHaveBeenLastCalledWith({
      animated: false,
      x: width - viewport.width,
      y: 0,
    })

    const measured = width + 240
    scrollTo.mockClear()
    measureContent(width + 80)
    measureContent(measured)
    expect(scrollTo).not.toHaveBeenCalled()
    await act(nextFrame)
    expect(scrollTo).toHaveBeenCalledTimes(1)
    expect(scrollTo).toHaveBeenCalledWith({
      animated: false,
      x: measured - viewport.width,
      y: 0,
    })

    scrollTo.mockClear()
    measureContent(measured + 80)
    const event = { nativeEvent: { contentOffset: { x: 100, y: 0 } } }
    scrollView().props.onScrollBeginDrag(event)
    expect(onScrollBeginDrag).toHaveBeenCalledWith(event)
    await act(nextFrame)
    measureContent(measured + 160)
    await act(nextFrame)
    expect(scrollTo).not.toHaveBeenCalled()
  }
)

test('exposes every RTL row and its action in data order after scrolling and reordering', async () => {
  await act(async () => {
    tree = TestRenderer.create(contents(items))
  })
  await act(async () => layout())

  const firstWindow = labels()
  expect(firstWindow).toContain(items[0])
  expect(firstWindow).not.toContain(items.at(-1))
  const rowInstances = () =>
    accessibleHosts()
      .filter((node) => node.type === 'Text')
      .map((node) => node.props.testID)
  const mounted = new Set(rowInstances())
  const contentWidth = items.length * itemWidth
  await act(async () => {
    scrollView().props.onScroll({
      nativeEvent: {
        contentOffset: { x: contentWidth - viewport.width - 24 * itemWidth, y: 0 },
        contentSize: { width: contentWidth, height: viewport.height },
        layoutMeasurement: viewport,
      },
    })
  })
  expect(labels()).toContain(items[24])
  expect(labels()).not.toContain(items[0])
  expect(rowInstances().some((id) => mounted.has(id))).toBe(true)

  const expected = (data: string[]) => data.flatMap((item) => [item, `Open ${item}`])
  await setReader(true)
  await act(async () => layout())
  expect(scrollView().props.style).toMatchObject({ direction: 'ltr' })
  expect(labels()).toEqual(expected(items))
  const groups = tree.root.findAll(
    (node) => String(node.type) === 'View' && node.props.style?.direction === 'rtl'
  )
  expect(groups).toHaveLength(items.length)
  for (const row of groups) {
    expect(row.props).toMatchObject({
      accessible: false,
      collapsable: Platform.OS !== 'ios',
    })
  }
  expect(cellPositions()).toEqual(items.map((_, i) => (items.length - 1 - i) * itemWidth))

  const lastAction = accessibleHosts().at(-1)!
  expect(lastAction.props.accessibilityRole).toBe('button')
  lastAction.props.onPress()
  expect(press).toHaveBeenCalledWith(items.at(-1))

  const reordered = [...items].reverse()
  await act(async () => tree.update(contents(reordered)))
  expect(labels()).toEqual(expected(reordered))

  const extended = [...reordered, 'New stop']
  await act(async () => tree.update(contents(extended)))
  expect(labels()).toEqual(expected(extended))
  const separators = tree.root.findAll(
    (node) => String(node.type) === 'View' && node.props.testID?.startsWith('separator-')
  )
  expect(separators.map((node) => node.props.testID)).toEqual(
    reordered.map((item) => `separator-${item}`)
  )
  await setReader(false)
  await act(async () => layout())
  expect(labels().length).toBeLessThan(reordered.length * 2)
})

export async function verifyReaderScrollWindow(dir: 'rtl' | 'ltr') {
  const records = Array.from({ length: 1000 }, (_, i) => `Card ${i}`)
  const props = { horizontal: true, dir, accessibilityScrollMode: 'window' as const }
  await setReader(true)
  await act(async () => {
    tree = TestRenderer.create(contents(records, props))
  })
  await act(async () => layout())
  const host = scrollView()
  const width = records.length * itemWidth
  // Native accessibility scroll actions emit ordinary physical scroll events.
  // The reader must keep the full range, with distinct actions on every page.
  for (const index of [0, 2, 500, 998, 996, 0]) {
    const x =
      dir === 'rtl' ? width - viewport.width - index * itemWidth : index * itemWidth
    await act(async () => {
      host.props.onScroll({
        nativeEvent: {
          contentOffset: { x, y: 0 },
          contentSize: { width, height: viewport.height },
          layoutMeasurement: viewport,
        },
      })
    })
    expect(tree.root.findAllByType(Row).length).toBeLessThan(20)
    for (const item of records.slice(index, index + 2)) {
      const actions = accessibleHosts().filter(
        (node) => node.props.accessibilityLabel === `Open ${item}`
      )
      expect(actions).toHaveLength(1)
      expect(labels()).toContain(item)
      actions[0]!.props.onPress()
      expect(press).toHaveBeenLastCalledWith(item)
    }
  }
  await setReader(false)
  expect(scrollView()).toBe(host)
  await setReader(true)
  expect(scrollView()).toBe(host)
}

test('a native adjustable pager exposes each selected page and bounds the reader mount across 1,002 cells', async () => {
  const records = Array.from({ length: 1002 }, (_, index) => `Poster ${index}`)
  const externalPager = (index: number, dir: 'ltr' | 'rtl' = 'rtl', data = records) =>
    contents(data, { horizontal: true, dir, accessibilityPageIndex: index })
  await setReader(true)
  await act(async () => {
    tree = TestRenderer.create(externalPager(1))
  })
  await act(async () => layout())
  const assertPage = (title: string) => {
    expect(tree.root.findAllByType(Row).length).toBeLessThan(20)
    expect(labels()).toEqual([title, `Open ${title}`])
    if (Platform.OS === 'android') {
      for (const row of tree.root.findAllByType(Row)) {
        expect(row.parent?.props.importantForAccessibility).toBe(
          row.props.item === title ? 'auto' : 'no-hide-descendants'
        )
      }
    }
    accessibleHosts().at(-1)!.props.onPress()
    expect(press).toHaveBeenLastCalledWith(title)
  }
  assertPage(records[1]!)
  const selectPage = (index: number) => act(async () => tree.update(externalPager(index)))
  for (const index of [2, 501, 999, 1000, 1]) {
    await selectPage(index)
    assertPage(records[index]!)
  }
  await act(async () => tree.update(externalPager(501, 'ltr')))
  await act(async () => layout())
  assertPage(records[501]!)
  const replaced = records.toReversed()
  await act(async () =>
    tree.update(externalPager(replaced.indexOf(records[501]!), 'ltr', replaced))
  )
  assertPage(records[501]!)
  await setReader(false)
  expect(labels().length).toBeGreaterThan(2)
  await setReader(true)
  assertPage(records[501]!)
})

test('installs a controlled refresh control on the native scroll view', async () => {
  const refresh = vi.fn()
  const contents = (refreshing: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <FastList
        renderList={renderList}
        data={items}
        renderItem={({ item }) => <Text>{item}</Text>}
        onRefresh={refresh}
        refreshing={refreshing}
      />
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = TestRenderer.create(contents(false))
  })
  const control = scrollView().props.refreshControl
  expect(control.type).toBe('RefreshControl')
  expect(control.props.refreshing).toBe(false)
  control.props.onRefresh()
  expect(refresh).toHaveBeenCalledOnce()
  await act(async () => tree.update(contents(true)))
  expect(scrollView().props.refreshControl.props.refreshing).toBe(true)
})

test('updates mounted rows when the direction or scroll axis changes', async () => {
  const data = items.slice(0, 3)
  const square = { width: viewport.width, height: viewport.width }
  const expected = data.map((_, index) => index * itemWidth)
  const list = (horizontal: boolean, dir: 'ltr' | 'rtl') => (
    <DirectionProvider dir={dir}>
      {contents(data, { horizontal }, square)}
    </DirectionProvider>
  )
  async function update(horizontal: boolean, dir: 'ltr' | 'rtl') {
    await act(async () => tree.update(list(horizontal, dir)))
    await act(async () => layout(square))
  }
  await act(async () => {
    tree = TestRenderer.create(list(true, 'ltr'))
  })
  await act(async () => layout(square))
  expect(cellPositions()).toEqual(expected)
  await update(true, 'rtl')
  expect(cellPositions()).toEqual([...expected].reverse())
  expect(
    tree.root.findAll(
      (node) => String(node.type) === 'View' && node.props.style?.direction === 'rtl'
    )
  ).toHaveLength(data.length)
  await update(false, 'rtl')
  expect(cellPositions('top')).toEqual(expected)
  expect(scrollView().props.style).toMatchObject({ direction: 'rtl' })
  const first = accessibleHosts()[0].props.testID
  await update(false, 'ltr')
  expect(scrollView().props.style).toMatchObject({ direction: 'ltr' })
  expect(accessibleHosts()[0].props.testID).toBe(first)
})

test('measures the latest horizontal row heights without replacing the scroll view', async () => {
  const data = items.slice(0, 2)
  const list = (locale: string, scale: number, rows = data, header = false) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <FastList
        renderList={renderList}
        horizontal
        dir="ltr"
        data={rows}
        keyExtractor={(item) => item}
        estimatedItemSize={itemWidth}
        ItemSeparatorComponent={null}
        ListHeaderComponent={header ? <Text testID="heading">Title</Text> : undefined}
        renderItem={({ item }) => (
          <Text
            accessible
            accessibilityLanguage={locale}
            accessibilityLabel={item}
            style={{ fontSize: 16 * scale }}
            testID={item}
          >
            {locale} {scale}
          </Text>
        )}
      />
    </ThestralUIProvider>
  )
  async function measure(item: string, height: number) {
    const label = tree.root.find(
      (node) => String(node.type) === 'Text' && node.props.testID === item
    )
    await act(async () => {
      for (let node = label.parent; node && node !== scrollView(); node = node.parent) {
        if (String(node.type) === 'View')
          node.props.onLayout?.({
            nativeEvent: { layout: { x: 0, y: 0, width: itemWidth, height } },
          })
      }
    })
    await act(nextFrame)
  }
  function extent() {
    const props = scrollView().props
    const flatten = (style: unknown) => Object.assign({}, ...[style].flat(Infinity))
    const content = flatten(props.contentContainerStyle).height
    return typeof content === 'number' ? content : flatten(props.style).height
  }
  await act(async () => {
    tree = TestRenderer.create(list('en', 1))
  })
  await act(async () => layout({ ...viewport, height: 0 }))
  const host = scrollView()
  await measure(data[0], 259)
  await measure(data[1], 60)
  expect(extent()).toBe(259)
  await measure(data[0], 44)
  expect(extent()).toBe(60)
  await act(async () => tree.update(list('fr', 1)))
  expect(
    tree.root.findAll((node) => String(node.type) === 'Text')[0].children.join('')
  ).toBe('fr 1')
  await measure(data[1], 44)
  expect(extent()).toBe(44)
  await act(async () => tree.update(list('fr', 2)))
  await measure(data[0], 90)
  expect(extent()).toBe(90)
  await act(async () => tree.update(list('fr', 1, data)))
  await measure(data[0], 44)
  expect(extent()).toBe(44)
  expect(scrollView()).toBe(host)
  await act(async () => tree.update(list('fr', 2, data)))
  await measure(data[0], 90)
  expect(extent()).toBe(90)
  await act(async () => tree.update(list('fr', 2, [data[1]])))
  await act(nextFrame)
  expect(extent()).toBe(44)
  await act(async () => tree.update(list('fr', 1, [data[1]], true)))
  await measure('heading', 120)
  expect(extent()).toBe(120)
  await act(async () => tree.update(list('fr', 1, [data[1]])))
  await act(nextFrame)
  expect(extent()).toBe(44)
  expect(scrollView()).toBe(host)
})

export async function verifyInitialRailHeight() {
  const heights = [216, 232]
  const scene = (loaded: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      {loaded ? (
        <FastList
          renderList={renderList}
          horizontal
          dir="ltr"
          data={items.slice(0, 2)}
          getFixedItemSize={() => itemWidth}
          renderItem={({ item }) => <Text>{item}</Text>}
        />
      ) : (
        <View style={{ height: 232 }} />
      )}
      <Text>Explore</Text>
    </ThestralUIProvider>
  )
  let mounted = 0
  await act(async () => {
    tree = TestRenderer.create(scene(false), {
      createNodeMock: ({ type, props }) => {
        if (type === 'ScrollView') {
          return {
            measure: (report: (...dimensions: number[]) => void) =>
              report(0, 0, viewport.width, 44, 0, 0),
          }
        }
        const { style, onLayout } = props as {
          style?: { flexDirection?: string }
          onLayout?: unknown
        }
        if (type === 'View' && style?.flexDirection === 'row' && onLayout) {
          return { offsetHeight: heights[mounted++] }
        }
        return null
      },
    })
  })
  await act(async () => tree.update(scene(true)))
  const extent = () =>
    Object.assign({}, ...scrollView().props.contentContainerStyle.flat(Infinity)).height
  expect(extent()).toBe(232)
  const rows = tree.root.findAll(
    (node) =>
      String(node.type) === 'View' &&
      node.props.style?.flexDirection === 'row' &&
      node.props.onLayout
  )
  expect(rows).toHaveLength(2)
  await act(async () => {
    for (const row of rows) {
      row.props.onLayout({
        nativeEvent: { layout: { x: 0, y: 0, width: itemWidth, height: 184.5 } },
      })
    }
  })
  await act(nextFrame)
  expect(extent()).toBe(184.5)
}

export async function verifyReaderRailHeight() {
  const scene = (data: string[], dir: 'ltr' | 'rtl' = 'rtl') => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <FastList
        renderList={renderList}
        horizontal
        dir={dir}
        data={data}
        getFixedItemSize={() => itemWidth}
        renderItem={({ item }) => <Text testID={item}>{item}</Text>}
      />
      <Pressable accessibilityRole="button" testID="following-action" />
    </ThestralUIProvider>
  )
  const first = items.slice(0, 2)
  await act(async () => {
    tree = TestRenderer.create(scene(first))
  })
  const extent = () =>
    Object.assign({}, ...[scrollView().props.contentContainerStyle].flat(Infinity)).height
  async function measure(label: string, height: number) {
    const text = tree.root.find(
      (node) => String(node.type) === 'Text' && node.props.testID === label
    )
    let row = text.parent
    while (row && !(String(row.type) === 'View' && row.props.onLayout)) row = row.parent
    await act(async () => {
      row!.props.onLayout({ nativeEvent: { layout: { ...viewport, height } } })
    })
    await act(nextFrame)
  }
  await act(async () => layout())
  await measure(first[0], 560)
  expect(extent()).toBe(560)
  for (const [enabled, prior, next] of [
    [true, 560, 632],
    [false, 632, 208],
  ] as const) {
    const old = scrollView()
    await setReader(enabled)
    await act(nextFrame)
    expect(scrollView()).not.toBe(old)
    // No replacement row has a layout yet. A collapse here can leave
    // the following action offscreen just after a reader requests it.
    expect(extent()).toBe(prior)
    await act(async () => layout())
    await measure(first[0], next)
    expect(extent()).toBe(next)
  }
  const replacement = items.slice(3, 5)
  await act(async () => tree.update(scene(replacement, 'ltr')))
  await act(async () => layout({ width: 288, height: 120 }))
  await measure(replacement[0], 0)
  expect(extent()).toBe(0)
  await measure(replacement[0], 92)
  expect(extent()).toBe(92)
  await act(async () => tree.update(scene([])))
  await act(nextFrame)
  expect(extent()).toBe(0)
  await act(async () => tree.update(scene(first)))
  await act(async () => layout())
  await measure(first[0], 236)
  expect(extent()).toBe(236)
}

export async function verifyPageHeight(direction: 'ltr' | 'rtl') {
  const pages = items.slice(0, 2)
  const scene = (index?: number) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <FastList
        renderList={renderList}
        horizontal
        dir={direction}
        data={pages}
        autoHeightPageIndex={index}
        snapToInterval={viewport.width}
        getFixedItemSize={() => viewport.width}
        renderItem={({ item }) => <Text testID={item}>{item}</Text>}
      />
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = TestRenderer.create(scene(0))
  })
  await act(async () => layout(viewport))
  const host = scrollView()
  const extent = () =>
    Object.assign({}, ...host.props.contentContainerStyle.flat(Infinity)).height
  async function measure(index: number, height: number) {
    const label = tree.root.find(
      (node) => String(node.type) === 'Text' && node.props.testID === pages[index]
    )
    let row = label.parent
    while (row && !(String(row.type) === 'View' && row.props.onLayout)) row = row.parent
    await act(async () => {
      row!.props.onLayout({ nativeEvent: { layout: { ...viewport, height } } })
    })
    await act(nextFrame)
  }
  async function select(index?: number) {
    await act(async () => tree.update(scene(index)))
    await act(nextFrame)
    expect(scrollView()).toBe(host)
  }
  await measure(0, 344)
  await measure(1, 441)
  expect(extent()).toBe(344)
  await select(1)
  expect(extent()).toBe(441)
  // Rotation can reflow an off-screen page without a second layout on selection.
  await measure(0, 208.5)
  expect(extent()).toBe(441)
  await select(0)
  expect(extent()).toBe(208.5)
  await select()
  expect(extent()).toBe(441)
  await select(99)
  expect(extent()).toBe(441)
}

export async function verifyGrowingRowContainer() {
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <FastList
          renderList={renderList}
          horizontal
          data={['Explore']}
          dir="ltr"
          getFixedItemSize={() => itemWidth}
          estimatedItemSize={itemWidth}
          ItemSeparatorComponent={null}
          renderItem={({ item }) => <Text testID="action">{item}</Text>}
        />
      </ThestralUIProvider>
    )
  })
  const host = scrollView()
  const extent = () => {
    const value = Object.assign(
      {},
      ...[host.props.contentContainerStyle].flat(Infinity)
    ).height
    return typeof value === 'number' ? value : 0
  }
  await act(async () => layout({ ...viewport, height: extent() }))
  for (const height of [120, 380, 72, 214]) {
    const action = tree.root.find(
      (node) => String(node.type) === 'Text' && node.props.testID === 'action'
    )
    await act(async () => {
      for (let node = action.parent; node && node !== host; node = node.parent) {
        if (String(node.type) === 'View') {
          node.props.onLayout?.({
            nativeEvent: { layout: { x: 0, y: 0, width: itemWidth, height } },
          })
        }
      }
    })
    await act(nextFrame)
    await act(async () => layout({ ...viewport, height: extent() }))
    expect(extent()).toBe(height)
    const layer = host.findAll(
      (node) =>
        String(node.type) === 'View' &&
        node.props.style?.opacity != null &&
        node.props.style?.minHeight != null
    )[0]
    const layerHeight = layer.props.style.height
    expect(layerHeight === '100%' ? extent() : layerHeight).toBe(height)
  }
  expect(scrollView()).toBe(host)
}

test('the horizontal scroll host hides its vertical indicator and keeps row controls in reading order', async () => {
  reader.enabled = true
  const rows = items.slice(0, 2)
  await act(async () => {
    tree = TestRenderer.create(contents(rows, { horizontal: true, dir: 'ltr' }))
  })
  await act(async () => layout())
  expect(scrollView().props.showsVerticalScrollIndicator).toBe(false)
  expect(labels()).toEqual(rows.flatMap((item) => [item, `Open ${item}`]))
  await act(async () =>
    tree.update(
      <ThestralUIProvider config={config} defaultTheme="light">
        <FastList
          renderList={renderList}
          horizontal
          showsVerticalScrollIndicator
          data={rows}
          renderItem={({ item }) => <Text>{item}</Text>}
        />
      </ThestralUIProvider>
    )
  )
  expect(scrollView().props.showsVerticalScrollIndicator).toBe(true)
})

test('scroll events within a recycled window leave its item renders stable', async ({
  onTestFinished,
}) => {
  // Exercise the current recycled window independently of its delayed buffer expansion.
  vi.useFakeTimers({
    toFake: [
      'Date',
      'setTimeout',
      'clearTimeout',
      'requestAnimationFrame',
      'cancelAnimationFrame',
    ],
  })
  onTestFinished(() => {
    vi.useRealTimers()
  })
  const commit = vi.fn()
  const Card = vi.fn(Row)
  const renderItem = ({ item }: { item: string }) => <Card item={item} />
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Profiler id="rail" onRender={commit}>
          <FastList
            renderList={renderList}
            horizontal
            dir="ltr"
            data={items}
            renderItem={renderItem}
            accessibilityLabel="Results"
            keyExtractor={(item) => item}
            ItemSeparatorComponent={null}
            estimatedItemSize={itemWidth}
            getFixedItemSize={() => itemWidth}
          />
        </Profiler>
      </ThestralUIProvider>
    )
  })
  await act(async () => layout())
  async function scroll(offset: number, runTimers = false) {
    await act(async () => {
      if (runTimers) vi.advanceTimersByTime(16)
      else vi.setSystemTime(Date.now() + 16)
      scrollView().props.onScroll({
        nativeEvent: {
          contentOffset: { x: offset, y: 0 },
          contentSize: { width: items.length * itemWidth, height: viewport.height },
          layoutMeasurement: viewport,
        },
      })
    })
  }
  const heights = new WeakMap<TestRenderer.ReactTestInstance, number>()
  async function deliverLayouts() {
    let delivered = 0
    const rows = tree.root.findAll(
      (node) =>
        String(node.type) === 'View' &&
        node.props.style?.flexDirection === 'row' &&
        node.props.onLayout
    )
    await act(async () => {
      for (const row of rows) {
        const label = row.find((node) => String(node.type) === 'Text').props
          .accessibilityLabel
        const height = viewport.height + (items.indexOf(label) % 3)
        if (heights.get(row) === height) continue
        heights.set(row, height)
        delivered++
        row.props.onLayout({
          nativeEvent: { layout: { x: 0, y: 0, width: itemWidth, height } },
        })
      }
    })
    if (delivered)
      await act(async () => {
        vi.advanceTimersToNextFrame()
      })
    return delivered
  }
  const takeTrace = (layouts: number) => {
    const result = {
      commits: commit.mock.calls.length,
      renders: Card.mock.calls.length,
      layouts,
    }
    commit.mockClear()
    Card.mockClear()
    return result
  }
  const instances = () =>
    new Set(
      accessibleHosts()
        .filter((host) => host.type === 'Text')
        .map((host) => host.props.testID)
    )
  await scroll(1)
  const initial = instances()
  const mount = takeTrace(await deliverLayouts())
  for (let i = 1; i <= 60; i++) await scroll(1 + i / 10)
  const steady = takeTrace(await deliverLayouts())
  expect(steady).toEqual({ commits: 0, renders: 0, layouts: 0 })
  await scroll(25 * itemWidth)
  expect(labels()).toContain(items[25])
  expect(labels()).not.toContain(items[0])
  const recycled = instances()
  expect([...recycled].filter((id) => initial.has(id))).toHaveLength(
    Math.min(recycled.size, initial.size)
  )
  const forward = takeTrace(await deliverLayouts())
  expect(forward.renders).toBeLessThanOrEqual(recycled.size)
  await scroll(0)
  expect(labels()).toContain(items[0])
  const reentry = takeTrace(await deliverLayouts())
  expect(mount).toEqual({ commits: 3, renders: 4, layouts: 4 })
  expect(forward).toEqual({ commits: 1, renders: 4, layouts: 4 })
  expect(reentry).toEqual({ commits: 1, renders: 3, layouts: 2 })

  // The expanded window must also stay stable with the normal frame clock running.
  await act(async () => {
    vi.advanceTimersByTime(1000)
  })
  await scroll(1, true)
  takeTrace(await deliverLayouts())
  for (let i = 1; i <= 60; i++) await scroll(1 + i / 10, true)
  expect(takeTrace(await deliverLayouts())).toEqual({
    commits: 0,
    renders: 0,
    layouts: 0,
  })
  accessibleHosts()
    .find((host) => host.props.accessibilityLabel === `Open ${items[0]}`)!
    .props.onPress()
  expect(press).toHaveBeenLastCalledWith(items[0])
})

test('equivalent key extractors preserve row contents across parent updates', async () => {
  const renderItem = vi.fn(({ item }: { item: string }) => <Row item={item} />)
  const commit = vi.fn()
  const fixedWidth = () => itemWidth
  const list = () => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Profiler id="rail" onRender={commit}>
        <FastList
          renderList={renderList}
          horizontal
          dir="ltr"
          data={items}
          renderItem={renderItem}
          keyExtractor={(item) => item}
          estimatedItemSize={itemWidth}
          getFixedItemSize={fixedWidth}
          ItemSeparatorComponent={null}
        />
      </Profiler>
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = TestRenderer.create(list())
  })
  await act(async () => layout())
  renderItem.mockClear()
  commit.mockClear()
  await act(async () => tree.update(list()))
  expect(commit).toHaveBeenCalledTimes(1)
  expect(renderItem).not.toHaveBeenCalled()
})

test.each([false, true])(
  'new horizontal lists enter the current reading mode (%s) with one scroll host each',
  async (enabled) => {
    const query = vi.spyOn(AccessibilityInfo, 'isScreenReaderEnabled')
    const attach = vi.fn()
    const measure = vi.fn((report: (...dimensions: number[]) => void) =>
      report(0, 0, viewport.width, viewport.height, 0, 0)
    )
    const Card = vi.fn(Row)
    const renderRow = ({ item }: { item: string }) => <Card item={item} />
    const rootCommit = vi.fn()
    const commit = vi.fn()
    const rows = items.slice(0, 4)
    const fixedWidth = () => itemWidth
    const section = (count: number) => (
      <Profiler id="root" onRender={rootCommit}>
        <ThestralUIProvider config={config} defaultTheme="light">
          {Array.from({ length: count }, (_, i) => (
            <Profiler key={i} id={String(i)} onRender={commit}>
              <FastList
                renderList={renderList}
                horizontal
                dir="ltr"
                refScrollView={attach}
                getFixedItemSize={fixedWidth}
                data={rows}
                renderItem={renderRow}
                estimatedItemSize={itemWidth}
                ItemSeparatorComponent={null}
              />
            </Profiler>
          ))}
        </ThestralUIProvider>
      </Profiler>
    )
    try {
      reader.enabled = enabled
      await act(async () => {
        tree = TestRenderer.create(section(1), {
          createNodeMock: ({ type }) => (type === 'ScrollView' ? { measure } : null),
        })
      })
      const listeners = reader.listeners.size
      attach.mockClear()
      measure.mockClear()
      query.mockClear()
      Card.mockClear()
      rootCommit.mockClear()
      commit.mockClear()
      await act(async () => tree.update(section(6)))
      const scrollHosts = tree.root.findAll((node) => String(node.type) === 'ScrollView')
      expect(rootCommit).toHaveBeenCalledTimes(2)
      expect(commit).toHaveBeenCalledTimes(11)
      expect(Card).toHaveBeenCalledTimes(20)
      expect(measure).toHaveBeenCalledTimes(5)
      expect(scrollHosts).toHaveLength(6)
      expect(labels()).toHaveLength(6 * rows.length * 2)
      expect(attach.mock.calls.filter(([host]) => host)).toHaveLength(5)
      expect(query).not.toHaveBeenCalled()
      expect(reader.listeners.size).toBe(listeners)
      await setReader(false)
      await setReader(true)
      expect(labels()).toHaveLength(6 * rows.length * 2)
    } finally {
      query.mockRestore()
    }
  }
)

test('publishes the first height immediately and coalesces later cell layouts in one frame', async () => {
  const header = vi.fn(() => <Text>Title</Text>)
  const footer = vi.fn(() => <Text>More</Text>)
  const commit = vi.fn()
  const Card = vi.fn(Row)
  await act(async () => {
    tree = TestRenderer.create(
      <Profiler id="root" onRender={commit}>
        <ThestralUIProvider config={config} defaultTheme="light">
          <FastList
            renderList={renderList}
            horizontal
            dir="ltr"
            data={items}
            renderItem={({ item }) => <Card item={item} />}
            estimatedItemSize={itemWidth}
            getFixedItemSize={() => itemWidth}
            ItemSeparatorComponent={null}
            ListHeaderComponent={header}
            ListFooterComponent={footer}
          />
        </ThestralUIProvider>
      </Profiler>
    )
  })
  await act(async () => layout())
  const frames = new Map<number, FrameRequestCallback>()
  let nextFrame = 0
  const request = vi
    .spyOn(globalThis, 'requestAnimationFrame')
    .mockImplementation((callback) => {
      frames.set(++nextFrame, callback)
      return nextFrame
    })
  const cancel = vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation((id) => {
    if (id != null) frames.delete(id)
  })
  const drain = () =>
    act(async () => {
      const ready = [...frames.values()]
      frames.clear()
      ready.forEach((callback) => callback(16))
    })
  const rows = tree.root.findAll(
    (node) =>
      String(node.type) === 'View' &&
      node.props.style?.flexDirection === 'row' &&
      node.props.onLayout
  )
  const deliver = (i: number, height: number) =>
    act(async () =>
      rows[i].props.onLayout({
        nativeEvent: { layout: { x: 0, y: 0, width: itemWidth, height } },
      })
    )
  const height = () =>
    Object.assign({}, ...scrollView().props.contentContainerStyle.flat(Infinity)).height
  try {
    await deliver(0, 60)
    expect(height()).toBe(60)
    expect(rows).toHaveLength(4)
    header.mockClear()
    footer.mockClear()
    commit.mockClear()
    Card.mockClear()
    for (const [i] of rows.entries()) await deliver(i, 61 + i)
    const beforeFrame = commit.mock.calls.length
    await drain()
    expect(beforeFrame).toBe(0)
    expect(commit).toHaveBeenCalledTimes(1)
    expect(height()).toBe(64)
    expect(header).not.toHaveBeenCalled()
    expect(footer).not.toHaveBeenCalled()
    expect(Card).not.toHaveBeenCalled()
    commit.mockClear()
    await deliver(3, 63)
    await deliver(2, 61)
    await drain()
    expect(height()).toBe(63)
    expect(commit).toHaveBeenCalledTimes(1)
    commit.mockClear()
    await deliver(3, 63)
    expect(frames.size).toBe(0)
    await deliver(0, 80)
    await deliver(0, 61)
    await drain()
    expect(commit).not.toHaveBeenCalled()
    for (const [i] of rows.entries()) await deliver(i, 0)
    await drain()
    expect(height()).toBe(0)
    await deliver(0, 74)
    expect(height()).toBe(74)
    commit.mockClear()
    await deliver(0, 90)
    expect(frames.size).toBe(1)
    await act(async () => tree.unmount())
    expect(frames.size).toBe(0)
    await drain()
    expect(commit).not.toHaveBeenCalled()
  } finally {
    request.mockRestore()
    cancel.mockRestore()
  }
})

test('uses cell heights delivered while a native route is hidden when it reappears', async () => {
  const rail = (mode: 'hidden' | 'visible') => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Activity mode={mode}>
        <FastList
          renderList={renderList}
          horizontal
          data={items.slice(0, 2)}
          renderItem={({ item }) => <Text>{item}</Text>}
          estimatedItemSize={itemWidth}
          getFixedItemSize={() => itemWidth}
          ItemSeparatorComponent={null}
        />
      </Activity>
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = TestRenderer.create(rail('visible'))
  })
  await act(async () => layout())
  const measured = tree.root
    .findAll(
      (node) =>
        String(node.type) === 'View' &&
        node.props.style?.flexDirection === 'row' &&
        node.props.onLayout
    )
    .map((node) => node.props.onLayout)
  expect(measured).toHaveLength(2)
  await act(async () => tree.update(rail('hidden')))
  await act(async () => {
    for (const [index, height] of [298, 272].entries()) {
      measured[index]({
        nativeEvent: { layout: { x: 0, y: 0, width: itemWidth, height } },
      })
    }
  })
  await act(async () => tree.update(rail('visible')))
  await act(nextFrame)
  const content = Object.assign(
    {},
    ...scrollView().props.contentContainerStyle.flat(Infinity)
  )
  expect(content.height).toBe(298)
})

test('revealing a retained rail restores measured rows and supplements without a new layout event', async () => {
  const data = items.slice(0, 2)
  const fixedWidth = () => itemWidth
  const renderItem = ({ item }: { item: string }) => <Text testID={item}>{item}</Text>
  const header = <Text testID="heading">Title</Text>
  const footer = <Text testID="foot">More</Text>
  const list = (mode: 'hidden' | 'visible', withHeader = true, withFooter = true) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Activity mode={mode}>
        <FastList
          renderList={renderList}
          horizontal
          dir="ltr"
          data={data}
          renderItem={renderItem}
          getFixedItemSize={fixedWidth}
          estimatedItemSize={itemWidth}
          ItemSeparatorComponent={null}
          ListHeaderComponent={withHeader ? header : undefined}
          ListFooterComponent={withFooter ? footer : undefined}
        />
      </Activity>
    </ThestralUIProvider>
  )
  const extent = () =>
    Object.assign({}, ...scrollView().props.contentContainerStyle.flat(Infinity)).height
  await act(async () => {
    tree = TestRenderer.create(list('visible'))
  })
  await act(async () => layout())
  await act(async () => {
    for (const [label, height] of [
      [data[0], 50],
      [data[1], 60],
      ['heading', 70],
      ['foot', 80],
    ] as const) {
      const node = tree.root.find(
        (item) => String(item.type) === 'Text' && item.props.testID === label
      )
      for (
        let frame = node.parent;
        frame && frame !== scrollView();
        frame = frame.parent
      ) {
        if (String(frame.type) === 'View')
          frame.props.onLayout?.({
            nativeEvent: { layout: { x: 0, y: 0, width: itemWidth, height } },
          })
      }
    }
  })
  await act(nextFrame)
  expect(extent()).toBe(80)
  const scroller = scrollView()
  await act(async () => tree.update(list('hidden')))
  await act(nextFrame)
  await act(async () => tree.update(list('visible')))
  await act(nextFrame)
  expect(scrollView()).toBe(scroller)
  expect(extent()).toBe(80)
  await act(async () => tree.update(list('visible', true, false)))
  await act(nextFrame)
  expect(extent()).toBe(70)
  await act(async () => tree.update(list('visible', false, false)))
  await act(nextFrame)
  expect(extent()).toBe(60)
})

test.each(['unmount', 'hide'] as const)(
  'releases native rail measurements, preferences and frame work on %s for 50 cycles',
  async (exit) => {
    const data = items.slice(0, 2)
    const rail = (
      <ThestralUIProvider config={config} defaultTheme="light">
        <FastList
          renderList={renderList}
          horizontal
          dir="rtl"
          data={data}
          estimatedItemSize={itemWidth}
          getFixedItemSize={() => itemWidth}
          ItemSeparatorComponent={null}
          renderItem={({ item }) => <Text>{item}</Text>}
        />
      </ThestralUIProvider>
    )
    const scene = (mode: 'hidden' | 'visible') => <Activity mode={mode}>{rail}</Activity>
    const event = (height: number) => ({
      nativeEvent: { layout: { width: itemWidth, height, x: 0, y: 0 } },
    })
    const readers = reader.listeners.size
    let mounted = false
    vi.useFakeTimers({
      toFake: [
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
      ],
    })
    try {
      const timers = vi.getTimerCount()
      const visit = async (pass: number) => {
        await act(async () => {
          if (mounted) tree.update(scene('visible'))
          else tree = TestRenderer.create(scene('visible'))
          mounted = true
        })
        await act(async () => layout())
        // Finish the recycler's initial placement before issuing new rail measurements.
        await act(async () => {
          vi.advanceTimersToNextFrame()
        })
        const rows = tree.root.findAll(
          (node) =>
            String(node.type) === 'View' &&
            node.props.style?.flexDirection === 'row' &&
            node.props.onLayout
        )
        expect(rows).toHaveLength(data.length)
        // FastList and its recycler each share one platform connection.
        expect(reader.listeners.size).toBe(readers + 2)
        const lateLayout = rows[0].props.onLayout
        const lateSize = scrollView().props.onContentSizeChange
        // Capture the actual per-list map from a cell write, without a runtime test API.
        const write = vi.spyOn(Map.prototype, 'set')
        let cells: Map<object, number>
        try {
          await act(async () => lateLayout(event(121 + pass)))
          const index = write.mock.calls.findIndex(
            ([key, value]) => key?.height === 121 + pass && value === key.height
          )
          expect(index).toBeGreaterThanOrEqual(0)
          cells = write.mock.contexts[index] as Map<object, number>
        } finally {
          write.mockRestore()
        }
        await act(async () => rows[1].props.onLayout(event(240 + pass)))
        expect(cells!.size).toBe(data.length)
        expect(vi.getTimerCount()).toBeGreaterThan(timers)
        await act(async () => {
          if (exit === 'hide') tree.update(scene('hidden'))
          else {
            tree.unmount()
            mounted = false
          }
        })
        expect(cells!.size).toBe(0)
        expect(reader.listeners.size).toBe(readers)
        expect(vi.getTimerCount()).toBe(timers)
        // A native event already in transit can arrive after layout-effect teardown.
        await act(async () => {
          lateLayout(event(999))
          lateSize?.(999, viewport.height)
        })
        expect(cells!.size).toBe(0)
        expect(vi.getTimerCount()).toBe(timers)
      }
      for (let pass = 0; pass < 50; pass++) await visit(pass)
    } finally {
      if (mounted) await act(async () => tree.unmount())
      vi.useRealTimers()
    }
  }
)

test('a fitted Android tab strip retains its scrolled host through touch passthrough', async () => {
  if (Platform.OS !== 'android') return
  const tabs = items.slice(0, 5)
  const options = {
    horizontal: true,
    dir: 'rtl' as const,
    role: 'tablist' as const,
    selectedTabIndex: 3,
    selectedTabOffset: viewport.width,
    accessibilityScrollMode: { pageSize: tabs.length },
  }
  await act(async () => {
    tree = TestRenderer.create(contents(tabs, options))
  })
  await setReader(true)
  await act(async () => layout())
  const host = scrollView()
  const ids = labels()
  expect(ids).toContain('Open Row 4')
  for (const enabled of [false, true]) {
    await setReader(enabled)
    expect(scrollView()).toBe(host)
    expect(labels()).toEqual(ids)
  }
  await setReader(false)
  await act(async () => tree.update(contents(items, options)))
  expect(tree.root.findByType(LegendList).props.recycleItems).toBe(true)
})
