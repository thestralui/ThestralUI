import * as renderList from '../../packages/integrations/rendering/legend-list/src/list.native'
import { LegendList } from '@legendapp/list/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Activity, createRef, type Ref } from 'react'
import { View } from 'react-native'
import { act, create } from 'react-test-renderer'
import { beforeEach, expect, onTestFinished, test, vi } from 'vitest'
import { FastList } from '@thestralui/private-ui/fast-list'
import type { FastListProps } from '@thestralui/private-ui/fast-list'
import type { FastListRef } from '../../packages/ui/src/components/layout/fast-list/fast-list.types'

const { scrollToEnd, scrollToOffset, scrollToIndex, native, firstPosition } = vi.hoisted(
  () => ({
    firstPosition: vi.fn(),
    scrollToEnd: vi.fn(),
    scrollToOffset: vi.fn(),
    scrollToIndex: vi.fn(),
    native: {
      immediate: false,
      ready: () => {},
      layout: () => {},
      scrollLeft: 0,
      scrollWidth: 1704,
      logicalOffset: 0,
      scrollTo: vi.fn(),
      drag: () => {},
    },
  })
)

beforeEach(() => {
  vi.clearAllMocks()
  native.scrollLeft = 0
  native.scrollWidth = 1704
  native.logicalOffset = 0
})

vi.mock('react-native', async (load) => {
  const rn = await load<typeof import('react-native')>()
  return {
    ...rn,
    Platform: { ...rn.Platform, OS: 'android' },
    I18nManager: { isRTL: false },
    findNodeHandle: (node: typeof native) =>
      node.scrollTo === native.scrollTo ? 27 : null,
    AccessibilityInfo: {
      addEventListener: () => ({ remove() {} }),
      isScreenReaderEnabled: async () => false,
    },
  }
})

vi.mock('@legendapp/list/react-native', async () => {
  const { useLayoutEffect, useImperativeHandle, useRef } = await import('react')
  const ports = {
    getNativeScrollRef: () => ({ ...native, scrollToEnd }),
    getState: () => ({
      contentLength: 1704,
      scrollLength: 412,
      scroll: native.logicalOffset,
      data: Array.from({ length: 12 }, (_, i) => i),
      startBuffered: 0,
      endBuffered: 3,
      sizeAtIndex: () => 142,
      positionAtIndex: (index: number) => 142 * index,
    }),
    scrollToOffset,
    scrollToIndex,
  }
  return {
    LegendList(props: {
      ref: Ref<typeof ports>
      initialScrollIndex?: FastListProps<number>['initialScrollIndex']
      initialScrollOffset?: number
      showImmediately?: boolean
      onReady?: () => void
      onLoad?: (event: { elapsedTimeInMs: number }) => void
      onLayout?: (event: {
        nativeEvent: { layout: { width: number; height: number } }
      }) => void
      onContentSizeChange?: (width: number, height: number) => void
      onScrollBeginDrag?: () => void
    }) {
      // Android can complete the child layout before the parent's ref is attached.
      const initial = useRef<typeof props | null>(props)
      useLayoutEffect(() => {
        native.immediate = !!initial.current?.showImmediately
        const onReady = initial.current?.onReady
        native.ready = () => onReady?.()
        const layout = initial.current?.onLayout
        native.layout = () =>
          layout?.({ nativeEvent: { layout: { width: 412, height: 342 } } })
        firstPosition(
          initial.current?.initialScrollIndex,
          initial.current?.initialScrollOffset
        )
        const beginDrag = initial.current?.onScrollBeginDrag
        native.drag = () => beginDrag?.()
        initial.current?.onContentSizeChange?.(1704, 342)
        initial.current?.onLoad?.({ elapsedTimeInMs: 5 })
        initial.current = null
      }, [])
      useImperativeHandle(props.ref, () => ports, [])
      return null
    },
  }
})

test('an RTL pager aligns the measured first page when its child loads before the parent layout', async () => {
  let tree!: ReturnType<typeof create>
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <FastList
          renderList={renderList}
          horizontal
          dir="rtl"
          snapToInterval={390}
          data={['first', 'next', 'last']}
          getFixedItemSize={() => 390}
          renderItem={() => null}
        />
      </ThestralUIProvider>
    )
  })
  expect(native.immediate).toBe(false)
  await vi.waitFor(() =>
    expect(scrollToEnd).toHaveBeenCalledExactlyOnceWith({ animated: false })
  )
  await act(async () => tree.unmount())
})

const config = createThestralUI(getDefaultThestralUIConfig('native'))
function controlFrames() {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
  onTestFinished(() => {
    vi.useRealTimers()
  })
  return () =>
    act(async () => {
      vi.advanceTimersToNextFrame()
    })
}

function rail(mode: 'hidden' | 'visible', props: Partial<FastListProps<number>> = {}) {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Activity mode={mode}>
        <FastList
          renderList={renderList}
          horizontal
          dir="rtl"
          data={Array.from({ length: 12 }, (_, index) => index)}
          getFixedItemSize={() => 142}
          renderItem={() => null}
          {...props}
        />
      </Activity>
    </ThestralUIProvider>
  )
}

test('retains the only measured RTL extent across a direction change before parent attachment', async () => {
  const nextFrame = controlFrames()
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(rail('visible', { dir: 'ltr' }))
  })
  await act(async () => tree.update(rail('visible')))
  await nextFrame()
  expect(scrollToEnd).toHaveBeenCalledExactlyOnceWith({ animated: false })
  await act(async () => tree.unmount())
})

test('replays an unfinished RTL page placement when a hidden route returns without another load', async () => {
  const nextFrame = controlFrames()
  const props = { snapToInterval: 142 }
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(rail('visible', props))
  })
  await act(async () => tree.update(rail('hidden', props)))
  await nextFrame()
  expect(scrollToEnd).not.toHaveBeenCalled()
  await act(async () => tree.update(rail('visible', props)))
  await nextFrame()
  expect(scrollToEnd).toHaveBeenCalledExactlyOnceWith({ animated: false })
  await act(async () => tree.unmount())
})

test('a caller-controlled RTL pager receives its first load with the current list attached', async () => {
  const nextFrame = controlFrames()
  const ref = createRef<FastListRef>()
  const onLoad = vi.fn(() => {
    void ref.current?.scrollToOffset({ offset: 284, animated: false })
  })
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(rail('visible', { snapToInterval: 142, ref, onLoad }))
  })
  await nextFrame()
  expect(onLoad).toHaveBeenCalledExactlyOnceWith({ elapsedTimeInMs: 5 })
  expect(scrollToOffset).toHaveBeenCalledExactlyOnceWith({ offset: 284, animated: false })
  expect(scrollToEnd).not.toHaveBeenCalled()
  await act(async () => tree.unmount())
})

test('an explicit Android tab selection preempts pending header alignment and survives return', async () => {
  const nextFrame = controlFrames()
  const ref = createRef<FastListRef>()
  const props = { ref, role: 'tablist' as const, ListHeaderComponent: () => null }
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(rail('visible', props))
  })
  void ref.current?.scrollToIndex({ index: 8, animated: false })
  await nextFrame()
  await act(async () => tree.update(rail('hidden', props)))
  await act(async () => tree.update(rail('visible', props)))
  await nextFrame()
  expect(scrollToIndex).toHaveBeenCalledExactlyOnceWith({ index: 8, animated: false })
  await act(async () => tree.unmount())
})

test.each(['dropped', 'applied', 'dragged', 'superseded'])(
  'confirms an RTL pager offset once against the physical scroller when the load request is %s',
  async (result) => {
    const nextFrame = controlFrames()
    const ref = createRef<FastListRef>()
    const onLoad = () => {
      void ref.current?.scrollToOffset({ offset: 284, animated: false })
    }
    let tree!: ReturnType<typeof create>
    await act(async () => {
      tree = create(rail('visible', { snapToInterval: 142, ref, onLoad }))
    })
    const target = 1704 - 412 - 284
    if (result === 'applied') native.scrollLeft = target
    if (result === 'dragged') native.drag()
    if (result === 'superseded')
      void ref.current!.scrollToIndex({ index: 5, animated: true })
    await nextFrame()
    await nextFrame()
    if (result === 'dropped') {
      expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({
        x: target,
        animated: false,
      })
    } else {
      expect(native.scrollTo).not.toHaveBeenCalled()
    }
    await act(async () => tree.unmount())
  }
)

test('restores the caller-selected first real LTR card after a dropped load offset', async () => {
  const nextFrame = controlFrames()
  const ref = createRef<FastListRef>()
  const onLoad = () => {
    void ref.current?.scrollToOffset({ offset: 142, animated: false })
  }
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(rail('visible', { dir: 'ltr', snapToInterval: 142, ref, onLoad }))
  })
  await nextFrame()
  await nextFrame()
  expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({ x: 142, animated: false })
  await act(async () => tree.unmount())
})

test('a mirrored rail can lose an apparently settled offset on its next layout', async () => {
  const nextFrame = controlFrames()
  const ref = createRef<FastListRef>()
  const onLoad = () => {
    void ref.current?.scrollToOffset({ offset: 284, animated: false })
  }
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(rail('visible', { snapToInterval: 142, ref, onLoad }))
  })
  const target = 1704 - 412 - 284
  native.scrollLeft = target
  await nextFrame()
  expect(native.scrollTo).not.toHaveBeenCalled()
  native.scrollLeft = 0
  await nextFrame()
  expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({ x: target, animated: false })
  await act(async () => tree.unmount())
})

test.each([0, 284])(
  'retains a parent offset of %d when it supersedes an RTL pager’s scheduled first placement',
  async (offset) => {
    const nextFrame = controlFrames()
    const ref = createRef<FastListRef>()
    let tree!: ReturnType<typeof create>
    await act(async () => {
      tree = create(rail('visible', { ref, snapToInterval: 142 }))
    })
    // A photo pager reasserts its selected page when its width becomes known.
    void ref.current!.scrollToOffset({ offset, animated: false })
    await nextFrame()
    await nextFrame()
    expect(scrollToOffset).toHaveBeenCalledExactlyOnceWith({ offset, animated: false })
    expect(scrollToEnd).not.toHaveBeenCalled()
    expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({
      x: 1704 - 412 - offset,
      animated: false,
    })
    await act(async () => tree.unmount())
  }
)

test.each(['cleared', 'dragged', 'replaced'])(
  'protects an apparently aligned LTR loop page when its native position is %s',
  async (result) => {
    const nextFrame = controlFrames()
    const ref = createRef<FastListRef>()
    const onLoad = () => {
      void ref.current!.scrollToOffset({ offset: 142, animated: false })
    }
    let tree!: ReturnType<typeof create>
    await act(async () => {
      tree = create(rail('visible', { dir: 'ltr', snapToInterval: 142, ref, onLoad }))
    })
    native.scrollLeft = 142
    await nextFrame()
    expect(native.scrollTo).not.toHaveBeenCalled()
    native.scrollLeft = 0
    if (result === 'dragged') native.drag()
    if (result === 'replaced')
      void ref.current!.scrollToOffset({ offset: 426, animated: false })
    await nextFrame()
    await nextFrame()
    if (result === 'dragged') expect(native.scrollTo).not.toHaveBeenCalled()
    else
      expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({
        x: result === 'replaced' ? 426 : 142,
        animated: false,
      })
    await act(async () => tree.unmount())
  }
)

test('an indexed loop retains its requested page when native layout resets the recycler offset', async () => {
  const nextFrame = controlFrames()
  let tree!: ReturnType<typeof create>
  scrollToIndex.mockImplementationOnce(() => {
    native.logicalOffset = 142
    native.scrollLeft = 142
  })
  await act(async () => {
    tree = create(
      rail('visible', {
        dir: 'ltr',
        snapToInterval: 142,
        initialScrollIndex: { index: 1, viewOffset: 135 },
      })
    )
  })
  await nextFrame()
  expect(native.scrollTo).not.toHaveBeenCalled()
  native.scrollLeft = 0
  native.logicalOffset = 0
  await nextFrame()
  expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({ x: 142, animated: false })
  await act(async () => tree.unmount())
})

test('a mirrored pager waits for the native content to accept its offset', async () => {
  const nextFrame = controlFrames()
  native.scrollWidth = 412
  const ref = createRef<FastListRef>()
  const onLoad = () => {
    void ref.current!.scrollToOffset({ offset: 0, animated: false })
  }
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(rail('visible', { ref, snapToInterval: 142, onLoad }))
  })
  await nextFrame()
  await nextFrame()
  expect(native.scrollTo).not.toHaveBeenCalled()
  native.scrollWidth = 1704
  await nextFrame()
  expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({ x: 1292, animated: false })
  await act(async () => tree.unmount())
})

test.each([false, true])(
  'a mirrored pager under a dialog keeps a late layout request unless dragged (drag %s)',
  async (drag) => {
    const nextFrame = controlFrames()
    const ref = createRef<FastListRef>()
    native.scrollWidth = 412
    let tree!: ReturnType<typeof create>
    await act(async () => {
      tree = create(rail('visible', { ref, snapToInterval: 142 }))
    })
    void ref.current!.scrollToOffset({ offset: 0, animated: false })
    for (let frame = 0; frame < 8; frame++) await nextFrame()
    expect(native.scrollTo).not.toHaveBeenCalled()
    if (drag) native.drag()
    native.scrollWidth = 1704
    native.layout()
    await nextFrame()
    native.layout()
    await nextFrame()
    if (drag) expect(native.scrollTo).not.toHaveBeenCalled()
    else
      expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({
        x: 1292,
        animated: false,
      })
    await act(async () => tree.unmount())
  }
)

test.each(['layout', 'drag', 'keyboard', 'page'])(
  'an aligned default RTL photo pager survives a late %s change behind a dialog',
  async (change) => {
    const nextFrame = controlFrames()
    const ref = createRef<FastListRef>()
    let tree!: ReturnType<typeof create>
    await act(async () => {
      tree = create(rail('visible', { ref, snapToInterval: 142 }))
    })
    // The owning surface reasserts page zero as soon as it knows its width.
    void ref.current!.scrollToOffset({ offset: 0, animated: false })
    native.scrollLeft = 1704 - 412
    for (let i = 0; i < 6; i++) await nextFrame()
    expect(native.scrollTo).not.toHaveBeenCalled()
    // A delayed layout can silently clear the position. A deliberate move
    // to the last page also ends at zero but updates the logical offset.
    if (change === 'drag') native.drag()
    if (change === 'keyboard') native.logicalOffset = 1704 - 412
    if (change === 'page')
      void ref.current!.scrollToOffset({ offset: 284, animated: true })
    native.scrollLeft = 0
    native.layout()
    await nextFrame()
    if (change === 'layout')
      expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({
        x: 1292,
        animated: false,
      })
    else expect(native.scrollTo).not.toHaveBeenCalled()
    await act(async () => tree.unmount())
  }
)

test.each(['dropped', 'applied', 'drag', 'keyboard', 'page'])(
  'checks the first RTL page after Android reports layout before applying a correction (%s)',
  async (outcome) => {
    const nextFrame = controlFrames()
    const ref = createRef<FastListRef>()
    let tree!: ReturnType<typeof create>
    await act(async () => {
      tree = create(rail('visible', { ref, snapToInterval: 142 }))
    })
    void ref.current!.scrollToOffset({ offset: 0, animated: false })
    await nextFrame()
    expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({ x: 1292, animated: false })
    // A command can reach the view before its child has committed the measured width.
    if (outcome === 'applied') native.scrollLeft = 1292
    if (outcome === 'drag') native.drag()
    if (outcome === 'keyboard') native.logicalOffset = 1292
    if (outcome === 'page') void ref.current!.scrollToIndex({ index: 1, animated: true })
    native.scrollTo.mockImplementation(({ x }) => {
      native.scrollLeft = x
    })
    try {
      for (let i = 0; i < 8; i++) await nextFrame()
      expect(native.scrollLeft).toBe(
        outcome === 'dropped' || outcome === 'applied' ? 1292 : 0
      )
      expect(native.scrollTo).toHaveBeenCalledTimes(outcome === 'dropped' ? 2 : 1)
      expect(scrollToEnd).not.toHaveBeenCalled()
    } finally {
      native.scrollTo.mockReset()
    }
    await act(async () => tree.unmount())
  }
)

test('a corrected RTL page survives another recycler placement with no viewport layout', async () => {
  const nextFrame = controlFrames()
  const ref = createRef<FastListRef>()
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(rail('visible', { ref, snapToInterval: 142 }))
  })
  void ref.current!.scrollToOffset({ offset: 0, animated: false })
  await nextFrame()
  expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({ x: 1292, animated: false })
  native.scrollLeft = 1292
  for (let i = 0; i < 5; i++) await nextFrame()
  native.scrollTo.mockClear()
  native.scrollLeft = 0
  native.ready()
  await nextFrame()
  expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({ x: 1292, animated: false })
  expect(scrollToEnd).not.toHaveBeenCalled()
  await act(async () => tree.unmount())
})

test('a known LTR snap offset reaches the first native render before header measurement', async () => {
  const nextFrame = controlFrames()
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(
      rail('visible', {
        dir: 'ltr',
        snapToInterval: 142,
        initialScrollIndex: { index: 1, viewOffset: 135 },
        initialScrollOffset: 142,
      })
    )
  })
  expect(firstPosition).toHaveBeenCalledExactlyOnceWith(undefined, 142)
  expect(native.immediate).toBe(true)
  expect(scrollToIndex).not.toHaveBeenCalled()
  await nextFrame()
  expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({ x: 142, animated: false })
  await act(async () => tree.unmount())
})

test('a gesture supersedes a supplied snap offset before a provisional layout settles', async () => {
  const nextFrame = controlFrames()
  let tree!: ReturnType<typeof create>
  native.scrollWidth = 412
  await act(async () => {
    tree = create(
      rail('visible', {
        dir: 'ltr',
        snapToInterval: 142,
        initialScrollIndex: { index: 1, viewOffset: 135 },
        initialScrollOffset: 142,
      })
    )
  })
  expect(firstPosition).toHaveBeenCalledExactlyOnceWith(undefined, 142)
  expect(native.immediate).toBe(true)
  native.drag()
  native.scrollWidth = 1704
  await nextFrame()
  expect(native.scrollTo).not.toHaveBeenCalled()
  await act(async () => tree.unmount())
})

test.each(['rtl', 'ltr'] as const)(
  'exposes %s card actions only after the first layout replaces the preview',
  async (dir) => {
    let tree!: ReturnType<typeof create>
    try {
      await act(async () => {
        tree = create(
          rail('visible', {
            dir,
            accessibilityScrollMode: 'window',
            ListHeaderComponent: <View />,
            ListFooterComponent: <View />,
            loadingPlaceholder: <View testID="venue-preview" />,
          })
        )
      })
      const list = tree.root.findByType(LegendList)
      const host = () => tree.root.findByType(LegendList).parent!.props
      expect(host().importantForAccessibility).toBe('no-hide-descendants')
      expect(host().pointerEvents).toBe('none')
      expect(
        tree.root.findAllByProps({ testID: 'venue-preview' }).length
      ).toBeGreaterThan(0)
      await act(async () => native.ready())
      expect(tree.root.findByType(LegendList)).toBe(list)
      expect(host().importantForAccessibility).toBeUndefined()
      expect(host().pointerEvents).toBeUndefined()
      expect(tree.root.findAllByProps({ testID: 'venue-preview' })).toHaveLength(0)
      expect(firstPosition).toHaveBeenCalledOnce()
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)

test('a first-page preview leaves the recycler in place until the measured page is ready', async () => {
  let tree!: ReturnType<typeof create>
  const props = {
    dir: 'ltr' as const,
    snapToInterval: 142,
    initialScrollIndex: { index: 1, viewOffset: 135 },
    initialScrollOffset: 142,
    loadingPlaceholder: <View testID="preview" />,
  }
  await act(async () => {
    tree = create(rail('visible', props))
  })
  const preview = tree.root
  expect(
    preview.findByProps({ importantForAccessibility: 'no-hide-descendants' }).props
      .pointerEvents
  ).toBe('none')
  expect(tree.root.findAllByProps({ testID: 'preview' }).length).toBeGreaterThan(0)
  await act(async () => native.ready())
  expect(tree.root.findAllByProps({ testID: 'preview' })).toHaveLength(0)
  expect(firstPosition).toHaveBeenCalledExactlyOnceWith(undefined, 142)
  await act(async () => tree.unmount())
})

test.each(['media', 'layout'] as const)(
  'keeps the inert first-page preview through a late %s callback',
  async (last) => {
    let tree!: ReturnType<typeof create>
    const scene = (ready: boolean) =>
      rail('visible', {
        initialContentReady: ready,
        loadingPlaceholder: <View testID="preview" />,
      })
    await act(async () => {
      tree = create(scene(false))
    })
    const hasPreview = () => tree.root.findAllByProps({ testID: 'preview' }).length > 0
    const media = () => tree.update(scene(true))
    const layout = () => native.ready()
    expect(hasPreview()).toBe(true)
    await act(async () => (last === 'media' ? layout() : media()))
    expect(hasPreview()).toBe(true)
    if (last === 'media') {
      // A late image must leave a measured pager available for a drag.
      expect(tree.root.findByType(LegendList).parent!.props.pointerEvents).toBeUndefined()
    }
    await act(async () => (last === 'media' ? media() : layout()))
    expect(hasPreview()).toBe(false)
    expect(firstPosition).toHaveBeenCalledOnce()
    await act(async () => tree.unmount())
  }
)

test('mirrored Android tabs restore native child order when the same strip returns to LTR', async () => {
  const order = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('expo', { modules: { ThestralMaterial: { setTabReadingOrder: order } } })
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(rail('visible', { role: 'tablist' }))
    })
    expect(order).toHaveBeenCalledExactlyOnceWith(27, true)
    order.mockClear()
    native.drag()
    expect(order).not.toHaveBeenCalled()
    native.layout()
    expect(order).toHaveBeenCalledExactlyOnceWith(27, true)
    expect(native.scrollTo).not.toHaveBeenCalled()
    expect(scrollToEnd).not.toHaveBeenCalled()
    order.mockClear()
    await act(async () => tree.update(rail('visible', { role: 'tablist', dir: 'ltr' })))
    expect(order).toHaveBeenCalledExactlyOnceWith(27, false)
    order.mockClear()
    native.layout()
    expect(order).toHaveBeenCalledExactlyOnceWith(27, false)
    order.mockClear()
    await act(async () => tree.update(rail('visible')))
    native.layout()
    expect(order).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
    await act(async () => tree?.unmount())
  }
})

test('a late tab layout restores RTL order after the cell commit and cancels stale work', async () => {
  const nextFrame = controlFrames()
  const order = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('expo', { modules: { ThestralMaterial: { setTabReadingOrder: order } } })
  const props = { role: 'tablist' as const, getFixedItemSize: undefined }
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(rail('visible', props))
    })
    native.ready()
    await nextFrame()
    order.mockClear()
    native.layout()
    expect(order).toHaveBeenCalledExactlyOnceWith(27, true)
    // Fabric can replace the native direction after reporting an unchanged width.
    native.layout()
    order.mockClear()
    await nextFrame()
    expect(order).toHaveBeenCalledExactlyOnceWith(27, true)
    expect(native.scrollTo).not.toHaveBeenCalled()
    expect(scrollToEnd).not.toHaveBeenCalled()
    native.layout()
    await act(async () => tree.update(rail('visible', { ...props, dir: 'ltr' })))
    expect(order).toHaveBeenLastCalledWith(27, false)
    order.mockClear()
    await nextFrame()
    expect(order).not.toHaveBeenCalled()
    await act(async () => tree.update(rail('visible', props)))
    native.layout()
    order.mockClear()
    await act(async () => tree.unmount())
    await nextFrame()
    expect(order).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
    await act(async () => tree?.unmount())
  }
})

test('fixed card actions follow native reading order after deferred placement and locale changes', async () => {
  const nextFrame = controlFrames()
  const order = vi.fn().mockResolvedValue(undefined)
  const tabs = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('expo', {
    modules: {
      ThestralMaterial: { setRailReadingOrder: order, setTabReadingOrder: tabs },
    },
  })
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(rail('visible'))
    })
    expect(order).toHaveBeenCalledWith(27, true)
    order.mockClear()
    native.drag()
    native.ready()
    await nextFrame()
    expect(order).toHaveBeenCalledExactlyOnceWith(27, true)
    expect(native.scrollTo).not.toHaveBeenCalled()
    expect(tabs).not.toHaveBeenCalled()
    await act(async () => tree.update(rail('visible', { dir: 'ltr' })))
    expect(order).toHaveBeenLastCalledWith(27, false)
    await act(async () => tree.update(rail('visible', { role: 'tablist', dir: 'rtl' })))
    tabs.mockClear()
    native.ready()
    await nextFrame()
    expect(tabs).toHaveBeenCalledExactlyOnceWith(27, true)
  } finally {
    vi.unstubAllGlobals()
    await act(async () => tree?.unmount())
  }
})

test('fixed rails restore reader order after a late height measurement without moving the viewport', async () => {
  const nextFrame = controlFrames()
  const order = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('expo', { modules: { ThestralMaterial: { setRailReadingOrder: order } } })
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(rail('visible'))
    })
    native.ready()
    await nextFrame()
    native.drag()
    order.mockClear()
    native.layout()
    native.layout()
    await nextFrame()
    expect(order).toHaveBeenCalledExactlyOnceWith(27, true)
    expect(native.scrollTo).not.toHaveBeenCalled()
    order.mockClear()
    native.layout()
    await act(async () => tree.unmount())
    await nextFrame()
    expect(order).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
    await act(async () => tree?.unmount())
  }
})

test('an intrinsic suggestion rail follows the reading direction without claiming the scroll position', async () => {
  const nextFrame = controlFrames()
  const order = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('expo', { modules: { ThestralMaterial: { setRailReadingOrder: order } } })
  const props = { getFixedItemSize: undefined }
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(rail('visible', props))
    })
    expect(order).toHaveBeenCalledWith(27, true)
    order.mockClear()
    native.ready()
    native.layout()
    await nextFrame()
    expect(order).toHaveBeenCalledExactlyOnceWith(27, true)
    await act(async () => tree.update(rail('visible', { ...props, dir: 'ltr' })))
    expect(order).toHaveBeenLastCalledWith(27, false)
    expect(scrollToEnd).not.toHaveBeenCalled()
    expect(native.scrollTo).not.toHaveBeenCalled()
    expect(scrollToOffset).not.toHaveBeenCalled()
    expect(scrollToIndex).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
    await act(async () => tree?.unmount())
  }
})

test.each(['reflow', 'drag', 'reader', 'caller', 'append'] as const)(
  'pins an Android RTL card rail through a measured width change after %s',
  async (change) => {
    const nextFrame = controlFrames()
    const ref = createRef<FastListRef>()
    const props = { ref, accessibilityScrollMode: 'window' as const }
    let tree!: ReturnType<typeof create>
    try {
      await act(async () => {
        tree = create(rail('visible', props))
      })
      await nextFrame()
      expect(scrollToEnd).toHaveBeenCalledExactlyOnceWith({ animated: false })
      native.scrollLeft = native.scrollWidth - 412
      if (change === 'reader') native.scrollLeft -= 142
      if (change === 'drag') native.drag()
      if (change === 'caller') ref.current!.scrollToOffset({ offset: 142 })
      if (change === 'append') {
        await act(async () => {
          tree.update(
            rail('visible', { ...props, data: Array.from({ length: 13 }, (_, i) => i) })
          )
        })
      }
      const resize = tree.root.findByType(LegendList).props.onContentSizeChange!
      scrollToEnd.mockClear()
      // A parent fits its cards to the measured pane. Android keeps the
      // old physical offset while the first card moves past the right edge.
      resize(1884, 342)
      native.scrollWidth = 1884
      await nextFrame()
      expect(scrollToEnd).toHaveBeenCalledTimes(change === 'reflow' ? 1 : 0)
      scrollToEnd.mockClear()
      resize(1884, 420)
      await nextFrame()
      expect(scrollToEnd).not.toHaveBeenCalled()
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)

test.each(['late edge', 'reader move', 'already aligned', 'drag', 'append'] as const)(
  'rechecks the Android RTL rail at the placement frame after a %s',
  async (change) => {
    const nextFrame = controlFrames()
    const props = { accessibilityScrollMode: 'window' as const }
    let tree!: ReturnType<typeof create>
    try {
      await act(async () => {
        tree = create(rail('visible', props))
      })
      await nextFrame()
      expect(scrollToEnd).toHaveBeenCalledOnce()
      scrollToEnd.mockClear()
      const resize = () => tree.root.findByType(LegendList).props.onContentSizeChange!
      const previous = native.scrollWidth - 412
      // The first end command can reach Android after Fabric reports the
      // fitted width. A reader can also move between that event and paint.
      native.scrollLeft = change === 'late edge' ? 0 : previous
      native.scrollWidth += 45
      if (change === 'already aligned') native.scrollLeft += 45
      resize()(native.scrollWidth, 342)
      if (change === 'late edge') native.scrollLeft = previous
      if (change === 'reader move') native.scrollLeft -= 142
      if (change === 'drag') native.drag()
      if (change === 'append') {
        await act(async () => {
          tree.update(
            rail('visible', { ...props, data: Array.from({ length: 13 }, (_, i) => i) })
          )
        })
        native.scrollWidth += 142
        resize()(native.scrollWidth, 342)
      }
      await nextFrame()
      expect(scrollToEnd).toHaveBeenCalledTimes(change === 'late edge' ? 1 : 0)
      if (change === 'already aligned') {
        native.scrollWidth += 12
        resize()(native.scrollWidth, 342)
        await nextFrame()
        expect(scrollToEnd).toHaveBeenCalledExactlyOnceWith({ animated: false })
      }
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)

test('selecting another RTL tab page restores child order without a resize or a second scroll', async () => {
  const nextFrame = controlFrames()
  const order = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('expo', { modules: { ThestralMaterial: { setTabReadingOrder: order } } })
  const page = (index: number) =>
    rail('visible', {
      role: 'tablist',
      selectedTabIndex: index,
      selectedTabOffset: index < 4 ? 420 : 0,
    })
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(page(3))
    })
    native.ready()
    await nextFrame()
    order.mockClear()
    scrollToOffset.mockClear()
    await act(async () => tree.update(page(4)))
    // The recycler can reapply its physical LTR direction while the
    // selected page moves, with no change to the outer dimensions.
    order.mockClear()
    await nextFrame()
    expect(order).toHaveBeenCalledExactlyOnceWith(27, true)
    expect(scrollToOffset).toHaveBeenCalledExactlyOnceWith({ offset: 0, animated: false })
    order.mockClear()
    await act(async () => tree.update(page(4)))
    await nextFrame()
    expect(order).not.toHaveBeenCalled()
    expect(scrollToOffset).toHaveBeenCalledTimes(1)
    await act(async () => tree.update(page(3)))
    await act(async () => tree.unmount())
    await nextFrame()
    expect(order).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
    await act(async () => tree?.unmount())
  }
})

test.each(['commit', 'keyboard', 'still pending', 'drag', 'unmount', 'append'] as const)(
  'a fitted RTL rail waits for a native end command still in flight at placement (%s)',
  async (outcome) => {
    const nextFrame = controlFrames()
    const props = { accessibilityScrollMode: 'window' as const }
    let tree!: ReturnType<typeof create>
    try {
      await act(async () => {
        tree = create(rail('visible', props))
      })
      await nextFrame()
      expect(scrollToEnd).toHaveBeenCalledOnce()
      const previous = native.scrollWidth - 412
      scrollToEnd.mockClear()
      native.scrollWidth += 45
      tree.root.findByType(LegendList).props.onContentSizeChange!(native.scrollWidth, 342)
      // The device can still return zero for both offsets on the next frame.
      await nextFrame()
      expect(scrollToEnd).not.toHaveBeenCalled()
      if (outcome === 'drag') native.drag()
      if (outcome === 'unmount') await act(async () => tree.unmount())
      if (outcome === 'append') {
        await act(async () => {
          tree.update(
            rail('visible', { ...props, data: Array.from({ length: 13 }, (_, i) => i) })
          )
        })
        tree.root.findByType(LegendList).props.onContentSizeChange!(
          native.scrollWidth + 142,
          342
        )
      }
      if (outcome !== 'still pending') native.scrollLeft = previous
      if (outcome === 'keyboard') native.scrollLeft -= 142
      for (let i = 0; i < 5; i++) await nextFrame()
      expect(scrollToEnd).toHaveBeenCalledTimes(outcome === 'commit' ? 1 : 0)
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)

test.each(['provisional', 'final', 'manual', 'drag'] as const)(
  'a fitted rail also handles two extents before the first Android placement (%s)',
  async (offset) => {
    const nextFrame = controlFrames()
    let tree!: ReturnType<typeof create>
    try {
      await act(async () => {
        tree = create(rail('visible', { accessibilityScrollMode: 'window' }))
      })
      const previous = native.scrollWidth - 412
      native.scrollWidth += 45
      tree.root.findByType(LegendList).props.onContentSizeChange!(native.scrollWidth, 342)
      await nextFrame()
      expect(scrollToEnd).toHaveBeenCalledOnce()
      scrollToEnd.mockClear()
      if (offset === 'drag') native.drag()
      native.scrollLeft =
        offset === 'manual'
          ? previous - 142
          : offset === 'final'
            ? previous + 45
            : previous
      await nextFrame()
      expect(scrollToEnd).toHaveBeenCalledTimes(offset === 'provisional' ? 1 : 0)
      await nextFrame()
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)

test('an Android rail populated before its first frame still reaches the reading edge', async () => {
  const nextFrame = controlFrames()
  const props = { accessibilityScrollMode: 'window' as const }
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(rail('visible', { ...props, data: [0, 1] }))
    })
    await act(async () => tree.update(rail('visible', props)))
    tree.root.findByType(LegendList).props.onContentSizeChange!(1884, 342)
    await nextFrame()
    expect(scrollToEnd).toHaveBeenCalledExactlyOnceWith({ animated: false })
  } finally {
    await act(async () => tree?.unmount())
  }
})

test.each([
  'mount',
  'fit',
  'provisional',
  'layout',
  'clamped',
  'locale',
  'aligned',
  'drag',
  'caller',
  'explicit',
  'switch',
] as const)(
  'a measured RTL tab strip places its first group on the only native extent after %s',
  async (phase) => {
    const nextFrame = controlFrames()
    const ref = createRef<FastListRef>()
    const tabs = (index = 0) =>
      rail('visible', {
        ref,
        role: 'tablist',
        selectedTabIndex: index,
        selectedTabOffset: index === 0 ? 0 : 420,
        initialScrollOffset: phase === 'explicit' ? 140 : undefined,
      })
    if (phase === 'aligned' || phase === 'clamped') native.scrollLeft = 1292
    if (phase === 'provisional') native.scrollWidth = 412
    let tree!: ReturnType<typeof create>
    try {
      await act(async () => {
        tree = create(
          phase === 'fit'
            ? rail('visible', { role: 'tablist', ListHeaderComponent: <View /> })
            : tabs()
        )
      })
      if (phase === 'fit') {
        await act(async () => tree.update(tabs()))
        tree.root.findByType(LegendList).props.onContentSizeChange!(1704, 342)
      }
      if (phase === 'layout') native.layout()
      if (phase === 'locale') {
        await act(async () =>
          tree.update(rail('visible', { role: 'tablist', dir: 'ltr' }))
        )
        await act(async () => tree.update(tabs()))
      }
      if (phase === 'drag') native.drag()
      if (phase === 'caller') ref.current!.scrollToOffset({ offset: 90 })
      if (phase === 'switch') await act(async () => tree.update(tabs(3)))
      await nextFrame()
      if (phase === 'provisional') {
        expect(native.scrollTo).not.toHaveBeenCalled()
        native.scrollWidth = 1704
        await nextFrame()
      }
      if (phase === 'clamped') {
        expect(native.scrollTo).not.toHaveBeenCalled()
        native.scrollLeft = 0
        await nextFrame()
      }
      if (
        ['mount', 'fit', 'provisional', 'layout', 'clamped', 'locale'].includes(phase)
      ) {
        expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({
          x: 1292,
          animated: false,
        })
      } else {
        expect(native.scrollTo).not.toHaveBeenCalled()
      }
      native.drag()
      native.scrollTo.mockClear()
      tree.root.findByType(LegendList).props.onContentSizeChange?.(1704, 414)
      await nextFrame()
      expect(native.scrollTo).not.toHaveBeenCalled()
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test.each(['drag', 'caller', 'selection', 'reader'] as const)(
  'an RTL tab group respects a %s move before Android reports the fitted width',
  async (move) => {
    const nextFrame = controlFrames()
    const ref = createRef<FastListRef>()
    const props = { ref, role: 'tablist' as const, selectedTabIndex: 0 }
    let tree!: ReturnType<typeof create>
    try {
      await act(async () => {
        tree = create(rail('visible', props))
      })
      native.layout()
      await act(async () =>
        tree.update(rail('visible', { ...props, selectedTabOffset: 0 }))
      )
      if (move === 'drag') native.drag()
      if (move === 'caller') ref.current!.scrollToIndex({ index: 6, animated: false })
      if (move === 'selection') {
        await act(async () =>
          tree.update(
            rail('visible', { ...props, selectedTabIndex: 4, selectedTabOffset: 420 })
          )
        )
      }
      const resize = tree.root.findByType(LegendList).props.onContentSizeChange!
      if (move === 'reader') native.scrollLeft = 1292
      resize(1704, 342)
      await nextFrame()
      if (move === 'reader') native.scrollLeft -= 142
      await nextFrame()
      expect(native.scrollTo).not.toHaveBeenCalled()
      if (move === 'selection')
        expect(scrollToOffset).toHaveBeenLastCalledWith({ offset: 420, animated: false })
      // A later physical width change must still align the new group.
      native.scrollWidth = 1850
      resize(1850, 342)
      await nextFrame()
      expect(native.scrollTo).toHaveBeenCalledExactlyOnceWith({
        x: 1850 - 412 - (move === 'selection' ? 420 : 0),
        animated: false,
      })
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

// Each fixture models a separate activity launch with its own native registry.
vi.mock(
  '../../packages/thestralui/dist/esm/setup/constants/index.native.js',
  async (load) => {
    const actual =
      await load<typeof import('../../packages/thestralui/src/setup/constants/index')>()
    return {
      ...actual,
      getNativeCapabilities: () => ({
        ...actual.getNativeCapabilities(),
        modules: (globalThis as any).expo?.modules ?? {},
      }),
    }
  }
)
