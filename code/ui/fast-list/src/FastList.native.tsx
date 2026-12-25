import { getNativeCapabilities } from '@thestralui/core'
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
  findNodeHandle,
  I18nManager,
  PixelRatio,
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

type MaterialOrder = {
  setRailReadingOrder?(tag: number, rtl: boolean): Promise<void>
  setTabReadingOrder?(tag: number, rtl: boolean): Promise<void>
}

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
  contributesHeight = true,
  ...props
}: ViewProps & {
  measure?: ReturnType<typeof useMeasureRowHeight>
  contributesHeight?: boolean
}) {
  const slot = useRef<{ height?: number; connected: boolean }>({ connected: false })
  const host = useRef<React.ComponentRef<typeof View>>(null)
  useLayoutEffect(() => {
    const cell = slot.current
    // Keep observing the other pages so a resize before selection is retained.
    if (!contributesHeight) return
    cell.connected = true
    // Use Fabric's untransformed row bounds before the first Android paint.
    // Waiting for onLayout can briefly collapse a newly loaded rail to 44 dp.
    if (cell.height === undefined && measure && Platform.OS === 'android') {
      const height = host.current?.offsetHeight
      if (height && height > 0) cell.height = height
    }
    // A retained native view can become visible again without another layout event.
    if (cell.height !== undefined) measure?.(cell, cell.height)
    return () => {
      cell.connected = false
      measure?.(cell)
    }
  }, [measure, contributesHeight])
  return (
    <View
      {...props}
      ref={measure && Platform.OS === 'android' ? host : undefined}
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

function useNativeRowHeights(fitPage: boolean, recyclerKey?: string) {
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
      // During a long jump the outgoing page can detach before the next one mounts.
      if (fitPage && next === 0) return
      latest.current = next
      if (!active.current) return
      // Let all first-layout events participate in the initial paint.
      if (hasHeight.current) frame.current ??= requestAnimationFrame(flush)
      else flush()
    },
    [flush, fitPage]
  )
  return { height, measure: useMeasureRowHeight(publish, recyclerKey) }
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
  props: LegendListProps<Item> & {
    ref: React.Ref<LegendListRef>
    loadingPlaceholder?: FastListProps<Item>['loadingPlaceholder']
    initialContentReady?: boolean
    alignFixedRail?: boolean
  }
) {
  const [loaded, setLoaded] = useState(false)
  const {
    loadingPlaceholder,
    initialContentReady = true,
    alignFixedRail,
    ...recycler
  } = props
  const { onLoad } = props
  const horizontalIOS = Platform.OS === 'ios' && props.horizontal
  const horizontalAndroid = Platform.OS === 'android' && props.horizontal
  const attached = useRef(false)
  const earlyLoad = useRef<Parameters<NonNullable<typeof onLoad>>[0] | null>(null)
  useLayoutEffect(() => {
    // An Android recycler can finish its first layout before exposing its ref.
    // A pager's onLoad must be able to scroll the newly attached list.
    attached.current = true
    if (earlyLoad.current) {
      const event = earlyLoad.current
      earlyLoad.current = null
      onLoad?.(event)
    }
    return () => {
      attached.current = false
    }
  }, [onLoad])
  const finishLayout = useCallback<NonNullable<typeof onLoad>>(
    (event) => {
      if (horizontalAndroid && !attached.current) {
        earlyLoad.current = event
        return
      }
      if (horizontalIOS) setLoaded(true)
      onLoad?.(event)
    },
    [horizontalAndroid, horizontalIOS, onLoad]
  )
  const tabStrip = (horizontalIOS || horizontalAndroid) && props.role === 'tablist'
  // LegendList mirrors the absolute cell positions but the header, cell layer
  // and footer are ordinary siblings in a physical LTR scroll view. Keep this
  // outer row in reading order without mirroring the individual cells twice.
  const mirroredEnds =
    horizontalAndroid &&
    props.rtl &&
    !!(props.ListHeaderComponent || props.ListFooterComponent)
  const supplementStyle = mirroredEnds ? ({ direction: 'rtl' } as const) : undefined
  // Fabric can anchor a footer while the recycler's cell layer has zero width.
  // Its first native layout would then scroll by the entire new layer width.
  const initialFooter =
    horizontalIOS &&
    !loaded &&
    !!props.ListFooterComponent &&
    props.initialScrollIndex == null &&
    props.initialScrollOffset == null &&
    !props.initialScrollAtEnd
  const placeholder =
    horizontalAndroid && props.data?.length ? loadingPlaceholder : undefined
  const list = (
    <LegendList
      {...recycler}
      onReady={
        placeholder
          ? () => {
              setLoaded(true)
              props.onReady?.()
            }
          : props.onReady
      }
      // The native scroll axis is physical LTR. Place an underfilled mirrored
      // strip at the right edge even when there is no scroll range.
      alignItemsAtEnd={tabStrip && props.rtl ? !mirroredEnds : props.alignItemsAtEnd}
      // A short fixed rail has no scroll range. Put the sole cell layer at
      // the same reading edge as a rail with a leading or trailing inset.
      contentContainerStyle={
        mirroredEnds || alignFixedRail
          ? [props.contentContainerStyle, { flexDirection: 'row-reverse', flexGrow: 1 }]
          : props.contentContainerStyle
      }
      ListHeaderComponentStyle={supplementStyle}
      ListFooterComponentStyle={supplementStyle}
      onLoad={
        (horizontalIOS && !tabStrip) || (horizontalAndroid && onLoad)
          ? finishLayout
          : onLoad
      }
      maintainVisibleContentPosition={
        (tabStrip && (horizontalIOS || props.rtl)) ||
        initialFooter ||
        props.snapToIndices?.length
          ? false
          : undefined
      }
    />
  )
  if (!placeholder) return list
  // The native recycler withholds its cells until it has applied the first
  // offset. Opacity alone still lets a reader focus a transparent action.
  // Release input at layout even if media is late so a drag can change pages.
  return (
    <View
      importantForAccessibility={loaded ? undefined : 'no-hide-descendants'}
      pointerEvents={loaded ? undefined : 'none'}
    >
      {list}
      {(!loaded || !initialContentReady) && (
        <View
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}
        >
          {placeholder}
        </View>
      )}
    </View>
  )
}

export function FastList<Item>(props: FastListProps<Item>) {
  const listRef = useRef<LegendListRef>(null)
  const {
    dir,
    accessibilityPageIndex,
    autoHeightPageIndex,
    accessibilityScrollMode,
    selectedTabIndex,
    selectedTabOffset,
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
  // Fixed pages may snap by item index instead of interval. When the first
  // snap is zero and there is no leading supplement, it owns the same
  // physical reading edge, even if the initial scroll command was dropped.
  const indexedStart =
    !!list.getFixedItemSize &&
    list.snapToIndices?.[0] === 0 &&
    !list.ListHeaderComponent &&
    list.role !== 'tablist'
  const startAtFirstPage =
    androidDefaultPosition &&
    list.horizontal &&
    rtl &&
    (!!list.snapToInterval || indexedStart) &&
    !list.onLoad
  const systemReader = useSyncExternalStore(
    list.horizontal ? subscribeReader : skipReader,
    list.horizontal ? getReader : noReader,
    noReader
  )
  // A service can temporarily release touch exploration for a drag.
  // Retain the caller's bounded page, including its tallest offscreen
  // item, so a pending reveal below it keeps the same scroll target.
  // The same opt-in keeps the physical offset of a fitted tab strip.
  // Remounting its recycler can move a selected tab to the opposite
  // edge when that tab belongs to two overlapping reading windows.
  const pageSize =
    typeof accessibilityScrollMode === 'object' ? accessibilityScrollMode?.pageSize : 0
  const reader =
    systemReader ||
    (Platform.OS === 'android' &&
      list.horizontal === true &&
      accessibilityPageIndex == null &&
      !!list.getFixedItemSize &&
      !list.snapToInterval &&
      !list.snapToIndices?.length &&
      Number.isSafeInteger(pageSize) &&
      list.data.length > 0 &&
      list.data.length <= pageSize)
  const page =
    reader &&
    accessibilityPageIndex !== undefined &&
    Number.isInteger(accessibilityPageIndex) &&
    accessibilityPageIndex >= 0 &&
    accessibilityPageIndex < list.data.length
      ? accessibilityPageIndex
      : undefined
  // Android's horizontal scroller can expose its full range independently of
  // the render window. Use it only for rails with known cell extents. Tabs and
  // snapping clients without an adjustable page control retain traversal order.
  const windowedRail =
    Platform.OS === 'android' &&
    accessibilityScrollMode === 'window' &&
    list.horizontal &&
    !!list.getFixedItemSize &&
    list.role !== 'tablist' &&
    !list.snapToInterval &&
    !list.snapToIndices?.length
  const keepAll = reader && page === undefined && !windowedRail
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
  const androidTabs =
    Platform.OS === 'android' && list.horizontal && list.role === 'tablist'
  // Intrinsic buttons and fixed cards share the same physical cell layer.
  // Their reading order is independent of how each width was obtained.
  const androidCards =
    Platform.OS === 'android' &&
    list.horizontal &&
    !androidTabs &&
    !list.snapToInterval &&
    !list.snapToIndices?.length
  // An underfilled chip row has no scroll range to move its physical LTR
  // viewport to the reading edge. Supplemented rows already reverse their
  // outer container. Fixed rails use the same outer row as supplemented rails.
  const alignIntrinsicRow =
    androidCards &&
    rtl &&
    usesDefaultPosition &&
    !list.getFixedItemSize &&
    !list.ListHeaderComponent &&
    !list.ListFooterComponent &&
    !list.onLoad
  // Android sorts sibling accessibility nodes by the native parent direction.
  // The list still lays out and scrolls using physical, left-based offsets.
  const orderChildren = useCallback(() => {
    if (!androidTabs && !androidCards) return
    const material = getNativeCapabilities().modules.ThestralMaterial as
      | MaterialOrder
      | undefined
    const order = androidTabs
      ? material?.setTabReadingOrder
      : material?.setRailReadingOrder
    if (!order) return
    const view = listRef.current?.getNativeScrollRef()
    const tag = view && findNodeHandle(view)
    // The recycler may unmount while the native UI queue resolves the tag.
    if (tag != null) void order.call(material, tag, rtl).catch(() => {})
  }, [androidCards, androidTabs, rtl])
  // A retained recycler may finish another placement cycle after onLoad.
  // Let Fabric commit the final cell branches before reapplying their order.
  const orderFrame = useRef<number | null>(null)
  const placed = useRef(false)
  const afterPlacement = useCallback(() => {
    orderFrame.current ??= requestAnimationFrame(() => {
      orderFrame.current = null
      placed.current = true
      orderChildren()
    })
  }, [orderChildren])
  useLayoutEffect(
    () => () => {
      if (orderFrame.current != null) cancelAnimationFrame(orderFrame.current)
      orderFrame.current = null
      placed.current = false
    },
    [listKey, orderChildren]
  )
  const selectedTab =
    androidTabs &&
    selectedTabIndex != null &&
    Number.isInteger(selectedTabIndex) &&
    selectedTabIndex >= 0 &&
    selectedTabIndex < list.data.length
      ? selectedTabIndex
      : undefined
  // A recycled strip may remount when a reader joins. Keep its initial
  // reading edge for tab zero, and reveal a later selection after layout.
  const tabOffset =
    selectedTab != null &&
    selectedTabOffset != null &&
    Number.isFinite(selectedTabOffset) &&
    selectedTabOffset >= 0
      ? selectedTabOffset
      : undefined
  const tabSelection = useRef<{ key: string; index?: number; offset?: number } | null>(
    null
  )
  const revealTab = useCallback(() => {
    const last = tabSelection.current
    const initial = last?.key !== listKey
    if (!initial && last.index === selectedTab && last.offset === tabOffset) return
    tabSelection.current = { key: listKey, index: selectedTab, offset: tabOffset }
    if (selectedTab == null || (initial && (selectedTab === 0 || !usesDefaultPosition)))
      return
    if (tabOffset != null) {
      void listRef.current?.scrollToOffset({ offset: tabOffset, animated: false })
    } else {
      void listRef.current?.scrollIndexIntoView({ index: selectedTab, animated: false })
    }
    // The new cells can inherit the physical LTR direction as the selected
    // page moves, without a resize to trigger the usual order refresh.
    if (!initial && rtl) afterPlacement()
  }, [afterPlacement, listKey, rtl, selectedTab, tabOffset, usesDefaultPosition])
  useLayoutEffect(() => {
    if (tabSelection.current?.key === listKey) revealTab()
  }, [listKey, revealTab])
  // The selected index can stay unchanged through rotation while Android
  // keeps a physical scroll offset from the wider viewport. Re-anchor only
  // on a real width change, after the recycler has applied its new bounds.
  const tabWidth = useRef(0)
  const tabFrame = useRef<number | null>(null)
  const cancelResize = useCallback(() => {
    if (tabFrame.current != null) cancelAnimationFrame(tabFrame.current)
    tabFrame.current = null
  }, [])
  useLayoutEffect(() => cancelResize, [cancelResize, listKey, selectedTab, tabOffset])
  const resizeTabs = useCallback<NonNullable<LegendListProps<Item>['onLayout']>>(
    ({ nativeEvent: { layout } }) => {
      orderChildren()
      // A later height measurement can restore the cell layer's physical
      // direction after this callback, even when the tab width is unchanged.
      if (rtl && placed.current) afterPlacement()
      if (layout.width <= 0 || layout.width === tabWidth.current) return
      const previous = tabWidth.current
      tabWidth.current = layout.width
      // Content measurement can precede the first viewport event. Its
      // pending placement will use the viewport we just received.
      if (!previous) return
      cancelResize()
      if (selectedTab == null || !usesDefaultPosition) return
      tabFrame.current = requestAnimationFrame(() => {
        tabFrame.current = null
        const handle = listRef.current
        if (!handle) return
        if (tabOffset != null) {
          void handle.scrollToOffset({ offset: tabOffset, animated: false })
          return
        }
        const state = handle.getState()
        const end = state.positionAtIndex(selectedTab) + state.sizeAtIndex(selectedTab)
        if (end <= layout.width) {
          // The scroll view is physically LTR. During rotation the recycler
          // can briefly translate a logical zero against the old width.
          // Let Android resolve the true end from its committed child bounds.
          const native = rtl ? handle.getNativeScrollRef() : null
          if (native) native.scrollToEnd({ animated: false })
          else void handle.scrollToOffset({ offset: 0, animated: false })
        } else {
          void handle.scrollIndexIntoView({ index: selectedTab, animated: false })
        }
      })
    },
    [
      afterPlacement,
      cancelResize,
      orderChildren,
      rtl,
      selectedTab,
      tabOffset,
      usesDefaultPosition,
    ]
  )
  const alignHeader = startAtFirstTab && !!list.ListHeaderComponent && !selectedTab
  const alignInitialPage = startAtFirstPage && list.data.length > 0
  const androidPager =
    Platform.OS === 'android' &&
    list.horizontal &&
    !!list.snapToInterval &&
    !!list.getFixedItemSize &&
    !list.snapToIndices?.length &&
    list.role !== 'tablist'
  // A caller with known snap geometry can supply the exact starting offset
  // alongside its logical index. The recycler resolves an index before it has
  // measured the header and ignores a simultaneous raw offset. Let Android
  // receive the known physical position in the first scroll-view commit.
  const exactPageOffset =
    androidPager &&
    !rtl &&
    !list.onLoad &&
    !list.initialScrollAtEnd &&
    typeof list.initialScrollIndex === 'object' &&
    list.initialScrollIndex != null &&
    list.initialScrollIndex.index > 0 &&
    list.initialScrollIndex.index < list.data.length - 1 &&
    list.initialScrollOffset === list.initialScrollIndex.index * list.snapToInterval!
      ? list.initialScrollOffset
      : undefined
  const indexedPage =
    androidPager &&
    !list.onLoad &&
    !list.initialScrollAtEnd &&
    (list.initialScrollOffset == null || exactPageOffset != null) &&
    typeof list.initialScrollIndex === 'object'
      ? list.initialScrollIndex
      : undefined
  // A parent can reassert its page from a width effect without an onLoad handler.
  // Its request supersedes automatic placement and needs the same native check.
  const measuredTabs = rtl && tabOffset != null && usesDefaultPosition
  const tabMoved = useRef(false)
  const verifyFirstIndex = alignInitialPage && indexedStart
  const verifyOffset =
    verifyFirstIndex || (androidPager && (usesDefaultPosition || !!indexedPage))
  const mirroredPage = rtl && !!indexedPage
  const placementKey =
    alignHeader || alignInitialPage || indexedPage || verifyOffset ? listKey : rtlStart
  // A reader moves between ordinary rows without issuing a drag event.
  // Once placed, appended rows must leave its current reading position alone.
  const pinOnce =
    (keepAll || !!windowedRail) &&
    list.role !== 'tablist' &&
    !list.snapToInterval &&
    !list.snapToIndices?.length
  const placement = useMemo(
    () => ({ key: placementKey, pinOnce }),
    [placementKey, pinOnce]
  )
  const connected = useRef<typeof placement | null>(null)
  const claimed = useRef<typeof placement | null>(null)
  const pending = useRef<typeof placement | null>(null)
  const pinnedRail = useRef<{
    placement: typeof placement
    count: number
    width: number
    placed: boolean
    previousWidth?: number
  } | null>(null)
  const requested = useRef<{
    placement: typeof placement
    offset?: number
    guarded?: boolean
  } | null>(null)
  const frame = useRef<number | null>(null)
  const confirmOffset = useCallback(() => {
    if (frame.current != null) return
    let remaining = 3
    let matched = false
    let corrected = false
    const check = () => {
      frame.current = null
      const request = requested.current
      if (request?.placement !== placement || connected.current !== placement) return
      const handle = listRef.current
      const view: ScrollViewInstance | null = handle?.getNativeScrollRef()
      if (!handle || !view) return
      const { contentLength, scrollLength, scroll } = handle.getState()
      // An indexed page includes the measured header and its view offset.
      const offset = request.offset ?? scroll
      const travel = Math.max(0, contentLength - scrollLength)
      const x = Math.max(0, Math.min(travel, rtl ? travel - offset : offset))
      const current = view.scrollLeft
      // A tall caption can replace the provisional rail height long after the
      // first page has settled. Android can then reset the viewport to zero
      // with the mounted cells still at the far end of the mirrored layer.
      // A drag cancels the request. A keyboard move also updates the
      // recycler's logical position, even if it lands at physical zero.
      if (request.guarded && (current !== 0 || Math.abs(scroll - offset) > 1)) {
        if (Math.abs(current - x) > 1) requested.current = null
        return
      }
      // The recycler can know every page width while the native child is
      // still empty. Fabric also exposes a provisional contentOffset before
      // Android clamps it during layout, in either reading direction.
      const measured =
        scrollLength > 0 &&
        contentLength >= scrollLength &&
        (view.scrollWidth ?? contentLength) + 1 >= x + scrollLength
      const atTarget = measured && Math.abs(current - x) <= 1
      const mirroredStart = alignInitialPage && offset === 0
      const awaitingCommit = mirroredStart && corrected && !atTarget
      if (
        remaining-- > 0 &&
        (!measured || awaitingCommit || (current !== 0 && (!atTarget || !matched)))
      ) {
        matched = atTarget
        frame.current = requestAnimationFrame(check)
        return
      }
      // A pager mounted behind a dialog can remain too small for the whole
      // frame budget. Stop polling, but let its next layout finish the request.
      if (!measured) return
      // A correction can itself arrive before the native child commits its
      // width. Keep checking page zero only while the recycler agrees it is
      // selected. A late placement can occur without a viewport resize.
      requested.current =
        mirroredPage || mirroredStart ? { placement, offset, guarded: true } : null
      if (Math.abs(current - x) > 1) {
        view.scrollTo({ x, animated: false })
        if ((mirroredPage || mirroredStart) && !corrected) {
          corrected = true
          frame.current = requestAnimationFrame(check)
        }
      }
    }
    frame.current = requestAnimationFrame(check)
  }, [placement, rtl, mirroredPage, alignInitialPage])
  const resumePage = useCallback(() => {
    if (requested.current?.placement === placement) confirmOffset()
  }, [placement, confirmOffset])
  const trackScrollRequests = !!placementKey || measuredTabs
  const attachList = useCallback(
    (handle: LegendListRef | null) => {
      if (!handle || !trackScrollRequests) {
        connectList(handle)
        return
      }
      // Section selection and reader actions can scroll without a physical drag.
      // A later content measurement must preserve the caller's chosen position.
      const claim = (offset?: number) => {
        if (measuredTabs) {
          // Fitting the initial group also asks for logical zero. Preserve
          // that verification, but yield to an explicit position or index.
          if (offset !== 0) tabMoved.current = true
          cancelResize()
        }
        claimed.current = placement
        pinnedRail.current = null
        requested.current = null
        if (verifyOffset && offset != null) {
          // Replace any queued scrollToEnd, including its frame callback.
          if (frame.current != null) cancelAnimationFrame(frame.current)
          frame.current = null
          pending.current = null
          requested.current = { placement, offset }
          confirmOffset()
        }
      }
      connectList({
        ...handle,
        scrollToIndex(options) {
          const first =
            verifyFirstIndex &&
            options.index === 0 &&
            options.animated === false &&
            !options.viewOffset &&
            !options.viewPosition
          claim(first ? 0 : undefined)
          return handle.scrollToIndex(options)
        },
        scrollToOffset(options) {
          claim(options.animated === false ? options.offset : undefined)
          return handle.scrollToOffset(options)
        },
      })
    },
    [
      connectList,
      placement,
      trackScrollRequests,
      measuredTabs,
      cancelResize,
      verifyOffset,
      verifyFirstIndex,
      confirmOffset,
    ]
  )
  const schedulePlacement = useCallback(() => {
    if (claimed.current === placement || frame.current != null) return
    // A nested Android rail may receive its only extent before attachment, or
    // lose the scheduled frame when its route hides. Keep that request until
    // the same list reconnects. Never apply it to a different direction.
    if (Platform.OS === 'android') pending.current = placement
    if (connected.current !== placement) return
    // The native view commits the new extent one frame after the JS size event.
    let endChecks = 3
    const place = () => {
      frame.current = null
      if (connected.current !== placement || claimed.current === placement) return
      const handle = listRef.current
      if (!handle) return
      if (alignHeader) {
        claimed.current = placement
        void handle.scrollToIndex(firstTabWithHeader)
      } else {
        const scroller: ScrollViewInstance | null = handle.getNativeScrollRef()
        if (!scroller) return
        const rail = pinnedRail.current
        const initialRail = rail?.placement === placement && !rail.placed
        if (initialRail) rail.placed = true
        if (rail?.placement === placement && rail.previousWidth != null) {
          // Two native measurements can arrive before the first command.
          // Keep the earlier width until Android confirms which one it used.
          if (initialRail) {
            scroller.scrollToEnd({ animated: false })
            frame.current = requestAnimationFrame(place)
            return
          }
          // Fabric can report the fitted width before the previous end command
          // lands. Check the physical position at placement time so a reader
          // moving in that interval keeps the newly selected card.
          const { scrollLength } = handle.getState()
          const edge = Math.max(0, rail.previousWidth - scrollLength)
          const current = scroller.scrollLeft
          // Android can still report zero here and commit the original
          // scrollToEnd immediately after this frame. Wait for its actual
          // offset. Zero alone never proves the reader is at the old edge.
          if (current === 0 && edge > 1 && endChecks-- > 0) {
            frame.current = requestAnimationFrame(place)
            return
          }
          rail.previousWidth = undefined
          claimed.current = placement
          pending.current = null
          if (Math.abs(current - Math.max(0, rail.width - scrollLength)) <= 1) return
          if (!Number.isFinite(current) || Math.abs(current - edge) > 1) {
            pinnedRail.current = null
            return
          }
        }
        if (placement.pinOnce || alignInitialPage) claimed.current = placement
        scroller.scrollToEnd({ animated: false })
        if (alignInitialPage && verifyOffset) {
          requested.current = { placement, offset: 0 }
          confirmOffset()
        }
      }
      pending.current = null
    }
    frame.current = requestAnimationFrame(place)
  }, [alignHeader, alignInitialPage, placement, verifyOffset, confirmOffset])
  useLayoutEffect(() => {
    connected.current = placement
    if (requested.current?.placement === placement) confirmOffset()
    if (pending.current === placement) schedulePlacement()
    return () => {
      connected.current = null
      if (frame.current != null) cancelAnimationFrame(frame.current)
      frame.current = null
    }
  }, [placement, schedulePlacement, confirmOffset])
  useLayoutEffect(() => {
    if (!indexedPage || claimed.current === placement) return
    claimed.current = placement
    const handle = listRef.current
    const { index } = indexedPage
    if (!handle || index <= 0 || !Number.isInteger(index)) return
    if (exactPageOffset != null) {
      requested.current = { placement, offset: exactPageOffset }
      confirmOffset()
      return
    }
    const state = handle.getState()
    // Android hides the whole layer while an initial index waits for a scroll
    // event. A measured, mounted page can take its exact position before paint.
    // Leave unmeasured pages and end alignment to the normal initial scroll.
    const measured =
      state.scrollLength > 0 &&
      index < state.data.length - 1 &&
      index >= state.startBuffered &&
      index <= state.endBuffered &&
      state.sizeAtIndex(index) > 0 &&
      Number.isFinite(state.positionAtIndex(index))
    if (measured) {
      void handle.scrollToIndex({ ...indexedPage, animated: false })
    }
    if (index < state.data.length - 1) {
      // Preserve the resolved gutter and viewOffset even if a subsequent
      // clamped native scroll event resets the recycler's observed position.
      requested.current = {
        placement,
        offset: measured ? handle.getState().scroll : undefined,
      }
      confirmOffset()
    }
  }, [indexedPage, placement, confirmOffset, exactPageOffset])
  // Width changes in a measured strip can follow the viewport event by
  // several frames, especially behind a dialog. Reapply the selected group
  // once per new extent. A free drag at a fixed width is left untouched.
  const measuredExtent = useRef(0)
  useLayoutEffect(
    () => () => {
      measuredExtent.current = 0
      tabMoved.current = false
    },
    [listKey, measuredTabs]
  )
  const alignTabExtent = useCallback(
    (width: number) => {
      if (width <= 0 || tabOffset == null) return
      if (measuredExtent.current === width) return
      const initial = measuredExtent.current === 0
      measuredExtent.current = width
      // A fitted strip can publish its only extent after its original
      // index command was clamped to zero. The first selected group then
      // lives beyond the right edge of the physical LTR scroll view.
      if (initial && (tabMoved.current || selectedTab !== 0 || tabOffset !== 0)) return
      cancelResize()
      let remaining = 3
      let matched = false
      const align = () => {
        tabFrame.current = null
        const handle = listRef.current
        const view: ScrollViewInstance | null = handle?.getNativeScrollRef()
        if (!handle || !view) return
        const { contentLength, scrollLength } = handle.getState()
        const viewport = tabWidth.current || scrollLength
        // The native child can still be the width of the unmeasured strip
        // on the first frame. Wait for its committed bounds before scrolling.
        if (!viewport || (view.scrollWidth ?? width) + 1 < width) {
          if (remaining-- > 0) tabFrame.current = requestAnimationFrame(align)
          return
        }
        // Keep subpixel spacing until Android rounds the final command.
        // The physical width wins when the recycler still has the old
        // orientation, but rounding it separately can expose a neighbour.
        const extent =
          Math.abs(contentLength - width) * PixelRatio.get() < 1 ? contentLength : width
        const x = Math.max(0, extent - viewport - tabOffset)
        if (initial) {
          const current = view.scrollLeft
          // Android can publish the intended offset, then clamp it to
          // zero on first layout. A move anywhere else belongs to the user.
          if (matched && current !== 0) return
          if (Math.abs(current - x) <= 1) {
            if (!matched && x > 1) {
              matched = true
              tabFrame.current = requestAnimationFrame(align)
            }
            return
          }
        }
        view.scrollTo({ x, animated: false })
      }
      tabFrame.current = requestAnimationFrame(align)
    },
    [selectedTab, tabOffset, cancelResize]
  )
  const pin = useCallback(
    (width: number) => {
      if (width <= 0) return
      if (Platform.OS === 'android' && placement.pinOnce) {
        // The first fixed width can be provisional until the parent measures
        // its pane. Keep the first card in view only if the same number of
        // cards reflowed and Android is still at the previous reading edge.
        const prior = pinnedRail.current
        if (
          claimed.current === placement ||
          (prior?.placement === placement &&
            (prior.placed || prior.count === list.data.length))
        ) {
          if (prior?.placement !== placement) return
          if (prior.count !== list.data.length) {
            claimed.current = placement
            pinnedRail.current = null
            pending.current = null
            return
          }
          if (prior.width === width) return
          prior.previousWidth ??= prior.width
          prior.width = width
          claimed.current = null
        } else {
          pinnedRail.current = {
            placement,
            count: list.data.length,
            width,
            placed: false,
          }
        }
      }
      schedulePlacement()
    },
    [schedulePlacement, placement, list.data.length]
  )
  const autoHeight =
    props.horizontal === true &&
    (props.style?.height == null || props.style.height === 'auto')
  const heightPage =
    autoHeight &&
    Platform.OS === 'android' &&
    autoHeightPageIndex !== undefined &&
    Number.isInteger(autoHeightPageIndex) &&
    autoHeightPageIndex >= 0 &&
    autoHeightPageIndex < list.data.length
      ? autoHeightPageIndex
      : undefined
  const { height, measure } = useNativeRowHeights(
    heightPage !== undefined,
    Platform.OS === 'android' ? listKey : undefined
  )
  // An initially empty Android viewport makes the recycler pin its cell layer to
  // the first row height. Give populated rails a provisional viewport until the
  // row measurements arrive so that the layer follows later text-size changes.
  const populated =
    list.data.length || list.ListHeaderComponent || list.ListFooterComponent
  // An empty replacement has no cells to report the end of the previous extent.
  const rowHeight = Platform.OS === 'android' ? (populated ? (height ?? 44) : 0) : height
  const contentHeight = autoHeight ? rowHeight : undefined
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
          contributesHeight={heightPage === undefined || info.index === heightPage}
          key={rowKey?.(info.item, info.index)}
          accessible={false}
          // Keep each row's actions after its label in the native reader.
          collapsable={Platform.OS !== 'ios' || !reader}
          accessibilityElementsHidden={page !== undefined && info.index !== page}
          importantForAccessibility={
            Platform.OS === 'android' && page !== undefined
              ? info.index === page
                ? 'auto'
                : 'no-hide-descendants'
              : undefined
          }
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
      heightPage,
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
      alignItemsAtEnd={alignIntrinsicRow ? true : undefined}
      alignFixedRail={Platform.OS === 'android' && !!rtlStart}
      {...list}
      // Android consumes a tap to stop an active fling. Let a short tab
      // strip settle promptly when the user swipes and chooses a tab.
      decelerationRate={list.decelerationRate ?? (androidTabs ? 'fast' : undefined)}
      ref={attachList}
      // The viewport and fixed snap offset are already known. Mount the
      // first cells with the rail instead of painting an empty page first.
      showImmediately={exactPageOffset != null}
      initialScrollIndex={
        exactPageOffset != null
          ? undefined
          : (list.initialScrollIndex ??
            (startAtFirstTab || startAtFirstPage ? 0 : undefined))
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
        // The vertical list owns its whole viewport, including any space
        // below the last row. Horizontal rails inherit the surrounding panel.
        ...(getNativeCapabilities().platform === 'ios' &&
          !list.horizontal && {
            backgroundColor: require('react-native').PlatformColor?.(
              'systemBackgroundColor'
            ),
          }),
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
      onContentSizeChange={measuredTabs ? alignTabExtent : rtlStart ? pin : undefined}
      onReady={
        androidCards || androidTabs
          ? afterPlacement
          : alignInitialPage && verifyOffset
            ? resumePage
            : undefined
      }
      // A measured card height can replace the provisional layout after
      // onReady. Fabric reapplies the physical direction during that commit.
      onLayout={
        androidTabs
          ? resizeTabs
          : androidCards
            ? afterPlacement
            : verifyOffset
              ? resumePage
              : undefined
      }
      onLoad={
        androidTabs || androidCards || alignInitialPage || mirroredPage
          ? (event) => {
              if (alignHeader || alignInitialPage) schedulePlacement()
              if (alignInitialPage || mirroredPage) resumePage()
              if (androidTabs || androidCards) orderChildren()
              if (androidTabs) revealTab()
              list.onLoad?.(event)
            }
          : list.onLoad
      }
      onScrollBeginDrag={
        placementKey || androidTabs
          ? (event) => {
              cancelResize()
              if (androidTabs) tabMoved.current = true
              claimed.current = placement
              pinnedRail.current = null
              requested.current = null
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
