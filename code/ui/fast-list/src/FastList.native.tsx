import {
  LegendList,
  type LegendListRef,
  type LegendListProps,
  useIsLastItem,
} from '@legendapp/list/react-native'
import { useDirection } from '@thestralui/use-direction'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import {
  AccessibilityInfo,
  I18nManager,
  Platform,
  type ScrollViewInstance,
  type ViewProps,
  View,
} from 'react-native'
import {
  type FastListProps,
  measureSupplement,
  useListDefaults,
  useListRenderer,
  useMeasureRowHeight,
} from './shared'

const readerListeners = new Set<() => void>()
let readerEnabled = false
let stopReader: (() => void) | undefined
const getReader = () => readerEnabled
const noReader = () => false
const skipReader = () => () => {}
// Leave room for the leading supplement when the first tab fits the viewport.
// An oversized tab still opens at its reading edge.
const firstTabWithHeader = {
  index: 0,
  animated: false,
  viewPosition: 1,
  viewPositionFallback: 'start',
} as const

function publishReader(enabled: boolean) {
  if (enabled === readerEnabled) return
  readerEnabled = enabled
  readerListeners.forEach((notify) => notify())
}

function subscribeReader(notify: () => void) {
  readerListeners.add(notify)
  if (readerListeners.size === 1) {
    let active = true
    let pending = true
    const subscription = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      (value) => {
        pending = false
        if (active) publishReader(value)
      }
    )
    void AccessibilityInfo.isScreenReaderEnabled().then(
      (value) => {
        if (pending) publishReader(value)
      },
      () => {}
    )
    stopReader = () => {
      active = false
      pending = false
      subscription.remove()
    }
  }
  return () => {
    readerListeners.delete(notify)
    if (!readerListeners.size) {
      stopReader?.()
      stopReader = undefined
    }
  }
}

function TrailingSeparator<Item>({
  component: Separator,
  item,
}: {
  component: NonNullable<FastListProps<Item>['ItemSeparatorComponent']>
  item: Item
}) {
  return useIsLastItem() ? null : <Separator leadingItem={item} />
}

function RowFrame({
  measure,
  ...props
}: ViewProps & {
  measure?: ReturnType<typeof useMeasureRowHeight>
}) {
  const slot = useRef<{ height?: number; connected: boolean }>({ connected: false })
  useLayoutEffect(() => {
    const cell = slot.current
    cell.connected = true
    // A retained native view can become visible again without another layout event.
    if (cell.height !== undefined) measure?.(cell, cell.height)
    return () => {
      cell.connected = false
      measure?.(cell)
    }
  }, [measure])
  return (
    <View
      {...props}
      onLayout={
        measure &&
        ((event) => {
          const cell = slot.current
          // Fabric can deliver layout while a retained route's effects are disconnected.
          cell.height = event.nativeEvent.layout.height
          if (cell.connected) measure(cell, cell.height)
        })
      }
    />
  )
}

function IntrinsicRowFrame({
  children,
  style,
  ...props
}: React.ComponentProps<typeof RowFrame>) {
  const [width, setWidth] = useState<number>()
  return (
    <RowFrame {...props} style={[style, { overflow: 'scroll', minWidth: width }]}>
      {/* The recycler measures its outer slot. Feed it the unconstrained content width,
          including the separator, so its clipped and tappable bounds grow together. */}
      <View
        style={{ flexDirection: 'row' }}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {children}
      </View>
    </RowFrame>
  )
}

function useNativeRowHeights() {
  const [height, setHeight] = useState<number>()
  const latest = useRef<number>(undefined)
  const applied = useRef<number>(undefined)
  const frame = useRef<number | null>(null)
  const active = useRef(true)
  const hasHeight = useRef(false)
  useLayoutEffect(() => {
    hasHeight.current = height !== undefined && height > 0
  }, [height])
  const flush = useCallback(() => {
    frame.current = null
    if (applied.current !== latest.current) {
      applied.current = latest.current
      setHeight(latest.current)
    }
  }, [])
  useEffect(() => {
    if (!active.current) flush()
    active.current = true
    return () => {
      active.current = false
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      frame.current = null
    }
  }, [flush])
  const publish = useCallback(
    (next: number) => {
      latest.current = next
      if (!active.current) return
      // Let all first-layout events participate in the initial paint.
      if (hasHeight.current) frame.current ??= requestAnimationFrame(flush)
      else flush()
    },
    [flush]
  )
  return { height, measure: useMeasureRowHeight(publish) }
}

function useMeasuredSupplement(
  slot: FastListProps<unknown>['ListHeaderComponent'],
  measure?: ReturnType<typeof useMeasureRowHeight>
) {
  return useMemo(
    () =>
      measure
        ? measureSupplement(slot, (element) => (
            <RowFrame accessible={false} measure={measure}>
              {element}
            </RowFrame>
          ))
        : slot,
    [slot, measure]
  )
}

function NativeRecycler<Item>(
  props: LegendListProps<Item> & { ref: React.Ref<LegendListRef> }
) {
  const [loaded, setLoaded] = useState(false)
  const { onLoad } = props
  const finishLayout = useCallback<NonNullable<typeof onLoad>>(
    (event) => {
      setLoaded(true)
      onLoad?.(event)
    },
    [onLoad]
  )
  const horizontalIOS = Platform.OS === 'ios' && props.horizontal
  const tabStrip = horizontalIOS && props.role === 'tablist'
  // Fabric can anchor a footer while the recycler's cell layer has zero width.
  // Its first native layout would then scroll by the entire new layer width.
  const initialFooter =
    horizontalIOS &&
    !loaded &&
    !!props.ListFooterComponent &&
    props.initialScrollIndex == null &&
    props.initialScrollOffset == null &&
    !props.initialScrollAtEnd
  return (
    <LegendList
      {...props}
      // The native scroll axis is physical LTR. Place an underfilled mirrored
      // strip at the right edge even when there is no scroll range.
      alignItemsAtEnd={tabStrip && props.rtl ? true : props.alignItemsAtEnd}
      onLoad={horizontalIOS && !tabStrip ? finishLayout : onLoad}
      maintainVisibleContentPosition={
        tabStrip || initialFooter || props.snapToIndices?.length ? false : undefined
      }
    />
  )
}

export function FastList<Item>(props: FastListProps<Item>) {
  const listRef = useRef<LegendListRef>(null)
  const {
    dir,
    accessibilityPageIndex,
    ref: connectList,
    renderItem,
    keyExtractor,
    ItemSeparatorComponent: Separator,
    ...list
  } = useListDefaults(props, listRef)
  delete list.scrollControls
  const direction = useDirection(dir, I18nManager.isRTL ? 'rtl' : 'ltr')
  const rtl = direction === 'rtl'
  const usesDefaultPosition =
    list.initialScrollIndex == null &&
    !list.initialScrollAtEnd &&
    list.initialScrollOffset == null
  const androidDefaultPosition = Platform.OS === 'android' && usesDefaultPosition
  // An offset based on estimated tab widths can leave the first Android RTL tab offscreen.
  // Targeting its logical index lets the recycler align it as the cells are measured.
  const startAtFirstTab =
    androidDefaultPosition && list.horizontal && rtl && list.role === 'tablist'
  // A mirrored pager needs its logical first cell measured before Android can
  // translate a zero offset to the physical end of its scrollable content.
  const startAtFirstPage =
    androidDefaultPosition &&
    list.horizontal &&
    rtl &&
    !!list.snapToInterval &&
    !list.onLoad
  const reader = useSyncExternalStore(
    list.horizontal ? subscribeReader : skipReader,
    list.horizontal ? getReader : noReader,
    noReader
  )
  const page =
    reader &&
    Platform.OS === 'ios' &&
    accessibilityPageIndex !== undefined &&
    Number.isInteger(accessibilityPageIndex) &&
    accessibilityPageIndex >= 0 &&
    accessibilityPageIndex < list.data.length
      ? accessibilityPageIndex
      : undefined
  const keepAll = reader && page === undefined
  const pinnedCells = useMemo(
    () =>
      keepAll
        ? { top: list.data.length }
        : page === undefined
          ? undefined
          : { indices: [page] },
    [keepAll, list.data.length, page]
  )
  const listKey = list.horizontal
    ? `${direction}-${keepAll ? 'reading' : 'scrolling'}`
    : 'vertical'
  // On Android a locally mirrored fixed rail can mount its cells on the right
  // while the physical scroll view still rests at zero. Align after native
  // content measurement; snapping and imperative onLoad clients own their start.
  const callerPositionsPager =
    !!list.onLoad && (!!list.snapToInterval || !!list.snapToIndices?.length)
  const pinReadingEdge =
    (Platform.OS === 'ios' && usesDefaultPosition && !callerPositionsPager) ||
    (androidDefaultPosition &&
      list.role !== 'tablist' &&
      !!list.getFixedItemSize &&
      !list.onLoad &&
      !list.snapToInterval &&
      !list.snapToIndices?.length)
  const rtlStart =
    pinReadingEdge && list.horizontal && rtl && list.data.length > 0 ? listKey : null
  const alignHeader = startAtFirstTab && !!list.ListHeaderComponent
  const alignInitialPage = startAtFirstPage && list.data.length > 0
  const placementKey = alignHeader || alignInitialPage ? listKey : rtlStart
  // A reader moves between ordinary rows without issuing a drag event.
  // Once placed, appended rows must leave its current reading position alone.
  const pinOnce =
    keepAll &&
    list.role !== 'tablist' &&
    !list.snapToInterval &&
    !list.snapToIndices?.length
  const placement = useMemo(
    () => ({ key: placementKey, pinOnce }),
    [placementKey, pinOnce]
  )
  const connected = useRef<typeof placement | null>(null)
  const claimed = useRef<typeof placement | null>(null)
  const frame = useRef<number | null>(null)
  const trackScrollRequests = Platform.OS === 'ios' && !!rtlStart
  const attachList = useCallback(
    (handle: LegendListRef | null) => {
      if (!handle || !trackScrollRequests) {
        connectList(handle)
        return
      }
      // Section selection and reader actions can scroll without a physical drag.
      // A later content measurement must preserve the caller's chosen position.
      connectList({
        ...handle,
        scrollToIndex(options) {
          claimed.current = placement
          return handle.scrollToIndex(options)
        },
        scrollToOffset(options) {
          claimed.current = placement
          return handle.scrollToOffset(options)
        },
      })
    },
    [connectList, placement, trackScrollRequests]
  )
  useLayoutEffect(() => {
    connected.current = placement
    return () => {
      connected.current = null
      if (frame.current != null) cancelAnimationFrame(frame.current)
      frame.current = null
    }
  }, [placement])
  const pin = useCallback(
    (width: number) => {
      if (
        claimed.current === placement ||
        connected.current !== placement ||
        frame.current != null ||
        width <= 0
      )
        return
      // The native view commits the new extent one frame after the JS size event.
      frame.current = requestAnimationFrame(() => {
        frame.current = null
        const scroller: ScrollViewInstance | null = listRef.current?.getNativeScrollRef()
        if (!scroller || claimed.current === placement) return
        if (placement.pinOnce) claimed.current = placement
        scroller.scrollToEnd({ animated: false })
      })
    },
    [placement]
  )
  const autoHeight =
    props.horizontal === true &&
    (props.style?.height == null || props.style.height === 'auto')
  const { height, measure } = useNativeRowHeights()
  // An initially empty Android viewport makes the recycler pin its cell layer to
  // the first row height. Give populated rails a provisional viewport until the
  // row measurements arrive so that the layer follows later text-size changes.
  const initialHeight =
    Platform.OS === 'android' &&
    (list.data.length || list.ListHeaderComponent || list.ListFooterComponent)
      ? 44
      : undefined
  const contentHeight = autoHeight ? (height ?? initialHeight) : undefined
  const wrapRows = list.horizontal && (rtl || reader || autoHeight)
  const measureRow = autoHeight ? measure : undefined
  const header = useMeasuredSupplement(list.ListHeaderComponent, measureRow)
  const footer = useMeasuredSupplement(list.ListFooterComponent, measureRow)
  const rowKey = reader ? keyExtractor : undefined
  const fixedItemSize = list.getFixedItemSize
  const renderRow = useCallback(
    (info: Parameters<typeof renderItem>[0]) => {
      const intrinsic = fixedItemSize?.(info.item, info.index, info.type) == null
      if (!wrapRows && !intrinsic) return renderItem(info)
      const Frame = intrinsic ? IntrinsicRowFrame : RowFrame
      return (
        <Frame
          measure={measureRow}
          key={rowKey?.(info.item, info.index)}
          accessible={false}
          // Keep each row's actions after its label in the native reader.
          collapsable={Platform.OS !== 'ios' || !reader}
          accessibilityElementsHidden={page !== undefined && info.index !== page}
          style={{ direction, flexDirection: 'row' }}
        >
          {renderItem(info)}
          {wrapRows && Separator && (
            <TrailingSeparator component={Separator} item={info.item} />
          )}
        </Frame>
      )
    },
    [
      fixedItemSize,
      renderItem,
      reader,
      page,
      rowKey,
      direction,
      Separator,
      measureRow,
      wrapRows,
    ]
  )
  const renderer = useListRenderer(
    list.horizontal ? renderRow : renderItem,
    list.extraData,
    list.getFixedItemSize
  )
  return (
    <NativeRecycler
      {...list}
      ref={attachList}
      initialScrollIndex={
        list.initialScrollIndex ?? (startAtFirstTab || startAtFirstPage ? 0 : undefined)
      }
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      contentContainerStyle={
        contentHeight === undefined ? undefined : { height: contentHeight }
      }
      // A negative bounce makes the recycler switch its RTL coordinate system mid-gesture.
      bounces={
        list.bounces ??
        (Platform.OS === 'ios' && list.horizontal && rtl ? false : undefined)
      }
      // Cells already have physical x positions. Prevent the native scroll
      // view from mirroring them a second time on an RTL device.
      style={{
        ...(contentHeight !== undefined ? { height: 'auto' as const } : {}),
        ...list.style,
        direction: list.horizontal ? 'ltr' : direction,
      }}
      // New axes need fresh cell positions. A reader joining a scrolled
      // horizontal list also needs slots allocated in reading order.
      key={listKey}
      keyExtractor={keepAll ? positionKey : keyExtractor}
      {...renderer}
      ItemSeparatorComponent={wrapRows ? undefined : Separator}
      rtl={rtl}
      refScrollView={list.refScrollView as LegendListProps<Item>['refScrollView']}
      onContentSizeChange={rtlStart ? pin : undefined}
      onLoad={
        alignHeader || alignInitialPage
          ? (event) => {
              // Wait for the native content extent before aligning the initial viewport.
              if (frame.current == null) {
                frame.current = requestAnimationFrame(() => {
                  frame.current = null
                  if (connected.current === placement && claimed.current !== placement) {
                    claimed.current = placement
                    if (alignHeader) {
                      void listRef.current?.scrollToIndex(firstTabWithHeader)
                    } else {
                      listRef.current
                        ?.getNativeScrollRef()
                        ?.scrollToEnd({ animated: false })
                    }
                  }
                })
              }
              list.onLoad?.(event)
            }
          : list.onLoad
      }
      onScrollBeginDrag={
        placementKey
          ? (event) => {
              claimed.current = placement
              list.onScrollBeginDrag?.(event)
            }
          : list.onScrollBeginDrag
      }
      recycleItems={!keepAll}
      alwaysRender={pinnedCells}
    />
  )
}

function positionKey(_item: unknown, index: number) {
  return String(index)
}
