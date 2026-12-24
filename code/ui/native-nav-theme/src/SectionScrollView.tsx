import type { NativeScrollEvent, NativeSyntheticEvent, ViewStyle } from 'react-native'
import { halfExtent } from './navigationMetrics'
import {
  Children,
  useCallback,
  useContext,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react'

import { Platform, ScrollView, useVoiceOver, View } from './navigationPrimitives'
import {
  SafeAreaInsetsContext,
  SafeAreaProvider,
  SafeAreaView,
} from './navigationSafeArea'
import { createNavigationScrollHook } from './navigationScroll'
import { NavigationScrollGroups } from './navigationScrollGroups'
import {
  mediaLayoutHeight,
  ScrollFocusRegion,
  SectionReaderGroup,
} from './scrollFocusRegion'

type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>
type Section = { id: string; body: ReactNode }

export interface SectionScrollViewProps {
  /** Reveal the hero without remounting the sections or losing their state. */
  ref?: Ref<{ scrollToTop(): void }>
  /** A responsive hero can budget space for the first section below the tabs.
   * The Android reading pane excludes the header, sticky tabs and fixed footer.
   * Until measured, and on other platforms, the renderer receives undefined. */
  hero: ReactNode | ((pane?: { height: number; tabHeight: number }) => ReactNode)
  sections: readonly Section[]
  renderTabs: (selected: number, reveal: (index: number) => void) => ReactNode
  /** The chrome floats over the media and reserves space once it reaches the media edge. */
  renderHeader?: (compact: boolean, titleVisible: boolean) => ReactNode
  mediaHeight?: number
  /** Distance from the media edge to the end of a title in the hero.
   * Keep the bar opaque at the media edge while that title is still visible. */
  titleRevealOffset?: number
  /** On Android, settle at section boundaries when each section fits.
   * Use 'pages' to add intermediate stops inside taller sections as well. */
  snapToSections?: boolean | 'pages'
  /** On Android, keep marked NavigationScrollGroup rows clear of the fixed
   * controls after a drag, even when scrolling freely between sections. */
  alignGroups?: boolean
  /** Reading distance below the sticky tabs, in points or as a percentage of the scroll viewport. */
  activationOffset?: number | `${number}%`
  footer?: ReactNode
  animated?: boolean
  testID?: string
}

const fill = { position: 'relative', flex: 1, minHeight: 0, overflow: 'hidden' } as const
const fixed = { position: 'absolute', left: 0, right: 0 } as const
const iosMedia = Platform.OS === 'ios'
const useSectionGesture = createNavigationScrollHook(false)

/** Let iOS scroll under a fixed footer and still bring the final row above it. */
function useScrollFooter(footer: ReactNode) {
  const [height, setHeight] = useState(0)
  const overlay = iosMedia && footer != null
  const bottom = overlay ? height : 0
  return {
    bottom,
    scrollInsets: overlay
      ? {
          contentInset: { bottom },
          scrollIndicatorInsets: { bottom },
          automaticallyAdjustsScrollIndicatorInsets: false,
        }
      : undefined,
    footer: overlay ? (
      <View
        pointerEvents="box-none"
        style={[fixed, { bottom: 0 }]}
        onLayout={({ nativeEvent: { layout } }) => setHeight(layout.height)}
      >
        {footer}
      </View>
    ) : (
      footer
    ),
  }
}

/** Use one coordinate space for anchors. Sticky controls get their own viewport space. */
export function SectionScrollView({
  ref,
  hero,
  sections,
  renderTabs,
  renderHeader,
  mediaHeight = 0,
  titleRevealOffset = 0,
  activationOffset = 0,
  snapToSections = false,
  alignGroups = false,
  footer,
  animated = true,
  testID,
}: SectionScrollViewProps) {
  const [scrollHost, setScrollHost] = useState<{
    scrollTo: (position: { y: number; animated: boolean }) => void
  } | null>(null)
  // Pages inside a long section can bisect a wrapped row. Reuse the
  // navigation gesture handler so only an actual drag adjusts the stop.
  // Tabs and reader focus continue to own their own reveals.
  const paged = Platform.OS === 'android' && snapToSections === 'pages'
  const { scrollGroups, scrollViewProps, scrollToTop, cancelDrag, hasActiveDrag } =
    useSectionGesture(
      { current: scrollHost },
      0,
      undefined,
      paged || alignGroups ? 'immediate' : undefined
    )
  useImperativeHandle(
    ref,
    () => ({ scrollToTop: () => scrollToTop(animated) }),
    [scrollToTop, animated]
  )
  const [anchors, setAnchors] = useState<ReadonlyMap<string, number>>(() => new Map())
  // Zero is a valid measured hero. On Android the first layout callback can
  // arrive after the route (and its absolute tab bar) has already painted.
  const [heroHeight, setHeroHeight] = useState<number | undefined>(
    Platform.OS === 'android' ? undefined : 0
  )
  const [tabHeight, setTabHeight] = useState(0)
  const [frameHeight, setFrameHeight] = useState(0)
  const responsiveHero = Platform.OS === 'android' && typeof hero === 'function'
  const [headerHeight, setHeaderHeight] = useState(0)
  const readingHeight = frameHeight - tabHeight - headerHeight
  const [position, setPosition] = useState({ y: 0, viewport: 0, contentHeight: 0 })
  const trailing = useScrollFooter(footer)
  const visibleHeight = Math.max(0, position.viewport - trailing.bottom)
  const covered = position.y + headerHeight
  const compact = covered >= mediaHeight
  const titleVisible = compact && covered >= mediaHeight + Math.max(0, titleRevealOffset)
  const top = compact ? headerHeight : 0
  const pinned = heroHeight !== undefined && position.y + top >= heroHeight
  const inset = top + (pinned ? tabHeight : 0)
  const tabsTop = Math.max(top, (heroHeight ?? 0) - position.y)
  const origin = position.y + inset
  const readingDistance =
    typeof activationOffset === 'number'
      ? Math.min(activationOffset, visibleHeight / 4)
      : (visibleHeight *
          Math.max(0, Math.min(100, Number.parseFloat(activationOffset)))) /
        100
  const readingLine = origin + (pinned ? readingDistance : 0)
  let selected = 0
  for (const [index, section] of sections.entries()) {
    const y = anchors.get(section.id)
    if (y !== undefined && y <= readingLine + 1) {
      selected = index
      // Jumping directly to a short section still selects its own tab.
      if (Math.abs(y - origin) <= 1) break
    }
  }
  const lastOffset = position.contentHeight - visibleHeight
  if (position.viewport > 0 && lastOffset > 0 && position.y >= lastOffset - 1) {
    selected = Math.max(0, sections.length - 1)
  }

  // Pinning changes the scroll viewport and the negative content margin
  // together. Resolve offsets in the same coordinates as a tab activation.
  // Taller sections keep continuous travel unless the caller requests pages.
  // A release can arrive after the inset changes and before Android reports
  // the smaller viewport. Page against the stationary frame so this handoff
  // cannot look like a window resize and cancel a valid cover drag.
  const pane =
    paged && frameHeight > 0
      ? readingHeight
      : visibleHeight + inset - tabHeight - headerHeight
  const coverDrag = useRef<
    | {
        origin: number
        cover: number
        anchor: number
        viewport: number
        pane: number
        settleFrom?: number
      }
    | undefined
  >(undefined)
  const stops = useMemo(() => {
    if (
      Platform.OS !== 'android' ||
      !snapToSections ||
      !animated ||
      !sections.length ||
      !tabHeight ||
      pane < 1 ||
      !Number.isFinite(lastOffset) ||
      lastOffset <= 0
    )
      return
    const positions = [0]
    const paginate = snapToSections === 'pages'
    let hasIntermediateStops = false
    let previous = 0
    let fittingCover: number | undefined
    let firstPage: number | undefined
    function append(end: number) {
      // Share the overlap equally so the last flick never advances by just
      // a sliver. No two stops can be further apart than the reading pane.
      let distance = end - previous
      if (paginate && distance > pane) {
        hasIntermediateStops = true
        let count = Math.ceil(distance / pane)
        // A short cover can pass under the tabs before the finger lifts.
        // If the next stop would skip the first screen of reading, add
        // that screen to Android's snap offsets and split the remainder.
        if (previous === fittingCover && previous + distance / count > pane) {
          firstPage = pane
          positions.push(pane)
          previous = pane
          distance = end - previous
          count = Math.ceil(distance / pane)
        }
        for (let step = 1; step < count; step++) {
          positions.push(previous + (distance * step) / count)
        }
      }
      if (distance > 0) positions.push(end)
      previous = end
    }
    for (const section of sections) {
      const y = anchors.get(section.id)
      if (y === undefined) return
      const start = Math.max(0, y - tabHeight - headerHeight)
      if (start < previous) return
      if (paginate) {
        append(Math.min(start, lastOffset))
        if (section === sections[0] && previous > 0 && previous < pane)
          fittingCover = previous
      } else {
        if (start - previous > pane) return
        if (start > previous && start < lastOffset) positions.push(start)
        previous = start
      }
    }
    if (paginate) append(lastOffset)
    else {
      if (lastOffset > previous + 1) return
      positions.push(lastOffset)
    }
    // A fitting section can still end beyond the first screen when its
    // cover is included. Protect that first drag without changing native
    // momentum between the remaining fitting sections.
    if (paginate && positions[2] > pane) firstPage = fittingCover
    return { positions, hasIntermediateStops, firstPage }
  }, [
    snapToSections,
    animated,
    sections,
    anchors,
    tabHeight,
    headerHeight,
    pane,
    lastOffset,
  ])

  function reveal(index: number) {
    const anchor = anchors.get(sections[index]?.id)
    if (anchor !== undefined) {
      cancelDrag()
      scrollHost?.scrollTo({
        y: Math.max(0, anchor - tabHeight - headerHeight),
        animated,
      })
    }
  }

  // Reader focus uses native rectangle requests, independent of the
  // gesture snap points. Treat a fitting cover and its pager as one row
  // when a reveal would otherwise leave a strip above the floating tabs.
  const Reader = paged ? SectionReaderGroup : undefined
  const cover = (
    <View onLayout={(event) => setHeroHeight(event.nativeEvent.layout.height)}>
      {typeof hero === 'function'
        ? hero(
            tabHeight > 0 && readingHeight > 0
              ? { height: readingHeight, tabHeight }
              : undefined
          )
        : hero}
    </View>
  )
  const content = (
    <>
      {Reader ? (
        <Reader accessible={false} collapsable={false}>
          {cover}
        </Reader>
      ) : (
        cover
      )}
      <View style={{ height: tabHeight }} />
      {/* Give the last stop enough travel to bring its first row to
                the tabs without leaving the previous section in the pane. */}
      {sections.map((section, index) => (
        <View
          key={section.id}
          style={stops && index === sections.length - 1 ? { minHeight: pane } : undefined}
          onLayout={(event) => {
            const y = event.nativeEvent.layout.y
            setAnchors((previous) =>
              previous.get(section.id) === y
                ? previous
                : new Map(previous).set(section.id, y)
            )
          }}
        >
          {section.body}
        </View>
      ))}
    </>
  )

  const grouped = scrollGroups ? (
    <NavigationScrollGroups.Provider value={scrollGroups}>
      {content}
    </NavigationScrollGroups.Provider>
  ) : (
    content
  )
  return (
    <View style={fill}>
      <ScrollFocusRegion
        style={fill}
        onLayout={
          responsiveHero || paged
            ? (event) => setFrameHeight(event.nativeEvent.layout.height)
            : undefined
        }
      >
        <ScrollView
          ref={setScrollHost}
          testID={testID}
          style={{ flex: 1, marginTop: inset }}
          {...(scrollGroups && {
            onTouchStartCapture: () => {
              coverDrag.current = undefined
              scrollViewProps.onTouchStartCapture?.()
            },
            onScrollBeginDrag: (event: ScrollEvent) => {
              const { contentOffset, layoutMeasurement } = event.nativeEvent
              // A reader can reveal part of the first section without
              // dismissing the cover. Once less than a tab row remains,
              // leave forward travel to the native section pager.
              const origin = contentOffset.y
              coverDrag.current =
                stops?.firstPage !== undefined &&
                (origin === 0 || (origin > 0 && origin + tabHeight <= stops.positions[1]))
                  ? {
                      origin,
                      cover: stops.positions[1],
                      anchor: stops.firstPage,
                      viewport: layoutMeasurement?.height ?? position.viewport,
                      pane,
                    }
                  : undefined
              scrollViewProps.onScrollBeginDrag(event)
            },
            onMomentumScrollEnd: (event: ScrollEvent) => {
              // Android may snap once more after the release command. Only
              // recover the earlier cover stop from this same page request.
              const drag = coverDrag.current
              const cover = drag?.settleFrom
              if (cover !== undefined) coverDrag.current = undefined
              // Pinning can report the same physical frame through two
              // different float conversions. Match release tolerances and
              // use the latest measured destination for the correction.
              const restore =
                drag &&
                cover !== undefined &&
                stops?.firstPage !== undefined &&
                Math.abs(stops.firstPage - drag.anchor) <= 1 &&
                Math.abs(stops.positions[1] - cover) <= 1 &&
                Math.abs(pane - drag.pane) <= 1 &&
                Math.abs(event.nativeEvent.contentOffset.y - cover) <= 1
              scrollViewProps.onMomentumScrollEnd?.(
                event,
                restore ? stops.firstPage : undefined
              )
            },
          })}
          {...(stops?.firstPage !== undefined && {
            onScrollEndDrag: ({
              nativeEvent: { contentOffset, layoutMeasurement },
            }: ScrollEvent) => {
              const drag = coverDrag.current
              coverDrag.current = undefined
              const anchor = stops.firstPage
              if (
                !drag ||
                // A tab or scroll-to-top command can precede Android's release.
                !hasActiveDrag() ||
                anchor === undefined ||
                Math.abs(stops.positions[1] - drag.cover) > 1 ||
                Math.abs(anchor - drag.anchor) > 1 ||
                Math.abs(pane - drag.pane) > 1
              )
                return
              // The pinned bar moves the native scroll view under the
              // finger. Android includes that change in its local touch
              // coordinates. Compare the actual pull with the reading pane.
              const shift = drag.viewport - (layoutMeasurement?.height ?? drag.viewport)
              const travel =
                contentOffset.y -
                drag.origin -
                Math.max(0, Math.min(shift, tabHeight + headerHeight))
              // The first reading stop is either the cover edge or the
              // extra page inserted just after it. A partial start can
              // carry a normal pull all the way through a short section.
              const cover = stops.positions[1]
              const next = stops.positions[cover < anchor ? 3 : 2]
              if (
                travel > halfExtent(pane) &&
                travel <= pane &&
                drag.origin + travel < next &&
                travel - anchor < halfExtent(pane)
              ) {
                if (cover < anchor) coverDrag.current = { ...drag, settleFrom: cover }
                scrollHost?.scrollTo({ y: anchor, animated })
              }
            },
          })}
          {...(stops && { snapToOffsets: stops.positions })}
          {...(stops?.hasIntermediateStops && { disableIntervalMomentum: true })}
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          {...trailing.scrollInsets}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onLayout={({ nativeEvent: { layout } }) => {
            const viewport = layout.height
            setPosition((previous) =>
              previous.viewport === viewport ? previous : { ...previous, viewport }
            )
          }}
          onContentSizeChange={(_, contentHeight) => {
            setPosition((previous) =>
              previous.contentHeight === contentHeight
                ? previous
                : { ...previous, contentHeight }
            )
          }}
          onScroll={({
            nativeEvent: { contentOffset, contentSize, layoutMeasurement },
          }) => {
            setPosition({
              y: contentOffset.y,
              viewport: layoutMeasurement.height,
              contentHeight: contentSize.height,
            })
          }}
        >
          <View style={{ position: 'relative', marginTop: -inset }}>
            {Reader ? (
              <Reader accessible={false} collapsable={false} keepRowsVisible>
                {grouped}
              </Reader>
            ) : (
              grouped
            )}
          </View>
        </ScrollView>
        <View
          accessibilityRole={Platform.OS === 'android' ? 'tablist' : undefined}
          pointerEvents={heroHeight === undefined ? 'none' : undefined}
          importantForAccessibility={
            heroHeight === undefined ? 'no-hide-descendants' : undefined
          }
          style={[fixed, { top: tabsTop }, heroHeight === undefined && { opacity: 0 }]}
          onLayout={(event) => setTabHeight(event.nativeEvent.layout.height)}
        >
          {renderTabs(selected, reveal)}
        </View>
        {renderHeader && (
          <View
            accessibilityRole={Platform.OS === 'android' ? 'toolbar' : undefined}
            pointerEvents="box-none"
            style={[fixed, { top: 0 }]}
            onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}
          >
            {renderHeader(compact, titleVisible)}
          </View>
        )}
      </ScrollFocusRegion>
      {trailing.footer}
    </View>
  )
}

export interface CollapsingMediaScrollViewProps {
  /** Reveal a newly expanded row. Measure its end from the start of the card,
   * including any handle. Already visible content keeps its scroll position.
   * When a reveal moves the card, the returned function can undo that movement
   * on collapse while the layout and reading position remain unchanged. */
  ref?: Ref<{ revealThrough(end: number): void | (() => void) }>
  media: ReactNode
  mediaHeight: number
  controls?: ReactNode
  /** Protect Android status icons over moving media. Match the system icon
   * style used while expanded. The compact header supplies its own surface. */
  statusBarProtection?: 'light-content' | 'dark-content'
  handle?: ReactNode
  /** Extra travel after the handle pins, before the card title reaches it. */
  collapseOffset?: number
  renderHeader: (compact: boolean) => ReactNode
  footer?: ReactNode
  /** Use the same transition as the bar to retire an inline title without moving the card. */
  children: ReactNode | ((compact: boolean) => ReactNode)
  testID?: string
}

const MediaViewport = iosMedia ? SafeAreaProvider : ScrollFocusRegion
const MediaControlBounds = iosMedia ? SafeAreaView : View
const mediaControlEdges = ['left', 'right'] as const

// Keep the entire system inset at a constant opacity, then fade into the
// picture over one more inset. Even white video under white icons clears 4.5:1.
const statusGradients = {
  'light-content': 'linear-gradient(180deg, rgba(0,0,0,0.58) 50%, rgba(0,0,0,0) 100%)',
  'dark-content':
    'linear-gradient(180deg, rgba(255,255,255,0.58) 50%, rgba(255,255,255,0) 100%)',
}

function MediaStatusProtection({ icons }: { icons: keyof typeof statusGradients }) {
  const top = useContext(SafeAreaInsetsContext)?.top
  if (!top || top <= 0) return null
  const style = {
    ...fixed,
    top: 0,
    height: 2 * top,
    experimental_backgroundImage: statusGradients[icons],
  } satisfies ViewStyle
  return <View accessible={false} pointerEvents="none" style={style} />
}

/** The card travels over a fixed media plane. Its handle pins just below the measured
 * navigation bar and the footer has its own space even when text size changes. */
export function CollapsingMediaScrollView({
  ref,
  media,
  mediaHeight,
  controls,
  statusBarProtection,
  handle,
  collapseOffset = 0,
  renderHeader,
  footer,
  children,
  testID,
}: CollapsingMediaScrollViewProps) {
  const [headerHeight, setHeaderHeight] = useState(0)
  const [compact, setCompact] = useState(false)
  const [controlHeight, setControlHeight] = useState(0)
  const [controlOffset, setControlOffset] = useState(0)
  const [viewportHeight, setViewportHeight] = useState<number>()
  const trailing = useScrollFooter(footer)
  const screenReader = useVoiceOver()
  // Android can reveal a paragraph as tall as the scroll viewport. A sticky
  // grip would paint inside its focus outline. Let it travel with the card
  // during reader navigation, just like the playback controls.
  const pinHandle = handle && !(Platform.OS === 'android' && screenReader)
  const controlsCovered =
    !screenReader && controlHeight > 0 && controlOffset >= controlHeight
  // Large Android type can wrap playback controls below the header. Let
  // the media grow to cover them. In a shorter window the picture stops at
  // the viewport edge, but the complete row remains in the scroll content.
  const actionHeight = Platform.OS === 'android' && controls ? controlHeight : 0
  const extent = actionHeight
    ? Math.max(mediaHeight, headerHeight + actionHeight)
    : mediaHeight
  const visibleMediaHeight = Math.min(extent, viewportHeight ?? extent)
  const readableHeight =
    viewportHeight === undefined ? extent : viewportHeight - trailing.bottom
  const cover = Math.max(
    actionHeight,
    Math.min(visibleMediaHeight, readableHeight) - headerHeight
  )
  const collapseAt = cover + Math.max(0, collapseOffset)
  const scrollY = useRef(0)
  const scrollHost = useRef<ComponentRef<typeof ScrollView>>(null)
  const handoff = useRef<{
    end: number
    y: number
    header: number
    viewport: number
  } | null>(null)
  const readerScroll = Platform.OS === 'android' && screenReader
  const manualScroll = useRef(false)
  const disclosure = useRef<{ y: number } | null>(null)
  useLayoutEffect(() => {
    disclosure.current = null
    handoff.current = null
  }, [actionHeight, mediaHeight, readableHeight, viewportHeight])
  useLayoutEffect(() => {
    // Only the expected change from controls to a compact title can
    // retain the original reveal. Later measurements invalidate it.
    if (!handoff.current || handoff.current.header === headerHeight) {
      disclosure.current = null
    }
  }, [cover, headerHeight])
  function beginManualScroll() {
    manualScroll.current = true
    handoff.current = null
    disclosure.current = null
  }
  function endManualScroll() {
    manualScroll.current = false
  }
  const revealThrough = useCallback(
    (end: number) => {
      handoff.current = null
      disclosure.current = null
      if (!viewportHeight || !Number.isFinite(end) || end <= 0) return
      const y = headerHeight + cover + end - readableHeight
      const origin = Math.max(0, scrollY.current)
      if (y <= origin) return
      if (!compact && y >= collapseAt) {
        handoff.current = { end, y, header: headerHeight, viewport: viewportHeight }
      }
      const request = { y }
      disclosure.current = request
      scrollHost.current?.scrollTo({ y, animated: false })
      return () => {
        if (disclosure.current !== request) return
        disclosure.current = null
        handoff.current = null
        // Only reverse a scroll acknowledged by the native view. A drag,
        // reader reveal or resize may already have moved it elsewhere.
        if (Math.abs(scrollY.current - request.y) <= 1) {
          scrollHost.current?.scrollTo({ y: origin, animated: false })
        }
      }
    },
    [collapseAt, compact, cover, headerHeight, readableHeight, viewportHeight]
  )
  useImperativeHandle(ref, () => ({ revealThrough }), [revealThrough])
  useLayoutEffect(() => {
    // The reveal can replace the media controls with a taller, wrapping
    // title. Correct that single handoff only if the user hasn't moved on.
    const pending = handoff.current
    if (
      !pending ||
      (pending.header === headerHeight && pending.viewport === viewportHeight)
    )
      return
    handoff.current = null
    if (
      compact &&
      pending.viewport === viewportHeight &&
      Math.abs(scrollY.current - pending.y) <= 1
    ) {
      const y = headerHeight + cover + pending.end - readableHeight
      if (y > scrollY.current) {
        // Correct the destination in place so a caller can still reverse
        // its own disclosure. Reader-initiated reveals have no such owner.
        if (disclosure.current) disclosure.current.y = y
        scrollHost.current?.scrollTo({ y, animated: false })
      }
    } else {
      disclosure.current = null
    }
  }, [compact, cover, headerHeight, readableHeight, viewportHeight])
  const updateChrome = useCallback(
    (y: number) => {
      setCompact(y >= collapseAt && y > 0)
      // Readers scroll to the next element. Keep that element in the scrolling
      // content so its identity survives the handoff from the media to the details.
      setControlOffset(screenReader ? 0 : Math.min(controlHeight, y))
    },
    [collapseAt, controlHeight, screenReader]
  )
  useLayoutEffect(() => {
    // A window or type-size change can move the media edge without a scroll event.
    updateChrome(scrollY.current)
  }, [updateChrome])
  return (
    <MediaViewport style={fill}>
      <View
        style={fill}
        onLayout={(event) =>
          setViewportHeight(mediaLayoutHeight(event.nativeEvent.layout.height))
        }
      >
        <View
          pointerEvents="none"
          accessible={false}
          style={[fixed, { top: 0, height: visibleMediaHeight }]}
        >
          {media}
        </View>
        {Platform.OS === 'android' && !compact && statusBarProtection && (
          <MediaStatusProtection icons={statusBarProtection} />
        )}
        <ScrollView
          ref={scrollHost}
          testID={testID}
          style={{ flex: 1, marginTop: headerHeight }}
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          {...trailing.scrollInsets}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          stickyHeaderIndices={pinHandle ? [1] : undefined}
          {...((readerScroll || (Platform.OS === 'android' && ref)) && {
            onScrollBeginDrag: beginManualScroll,
            onScrollEndDrag: endManualScroll,
            onMomentumScrollBegin: beginManualScroll,
            onMomentumScrollEnd: endManualScroll,
          })}
          onScroll={({ nativeEvent }) => {
            const { y } = nativeEvent.contentOffset
            if (disclosure.current && Math.abs(y - disclosure.current.y) > 1) {
              disclosure.current = null
            }
            // Android's SHOW_ON_SCREEN moves the host without calling
            // revealThrough. Preserve the newly exposed edge of the card
            // if the compact bar subsequently grows into the viewport.
            if (
              readerScroll &&
              !manualScroll.current &&
              !handoff.current &&
              !compact &&
              viewportHeight &&
              scrollY.current < collapseAt &&
              y >= collapseAt
            ) {
              handoff.current = {
                end: y + readableHeight - headerHeight - cover,
                y,
                header: headerHeight,
                viewport: viewportHeight,
              }
            } else if (handoff.current && Math.abs(y - handoff.current.y) > 1) {
              handoff.current = null
            }
            scrollY.current = y
            updateChrome(y)
          }}
        >
          <MediaControlBounds
            {...(iosMedia && { edges: mediaControlEdges })}
            collapsable={false}
            pointerEvents="box-none"
            style={{ height: cover, justifyContent: 'flex-end', overflow: 'hidden' }}
          >
            {controls && (
              <View
                pointerEvents={controlsCovered ? 'none' : 'box-none'}
                aria-hidden={controlsCovered}
                importantForAccessibility={
                  controlsCovered ? 'no-hide-descendants' : 'auto'
                }
                onLayout={(event) => {
                  const height = event.nativeEvent.layout.height
                  if (height > 0) setControlHeight(mediaLayoutHeight(height))
                }}
                style={{
                  display: controlsCovered ? 'none' : 'flex',
                  transform: [{ translateY: controlOffset }],
                }}
              >
                {controls}
              </View>
            )}
          </MediaControlBounds>
          {handle && <View>{handle}</View>}
          {typeof children === 'function' ? children(compact) : children}
        </ScrollView>
        <View
          pointerEvents="box-none"
          style={[fixed, { top: 0 }]}
          onLayout={(event) =>
            setHeaderHeight(mediaLayoutHeight(event.nativeEvent.layout.height))
          }
        >
          {renderHeader(compact)}
        </View>
      </View>
      {trailing.footer}
    </MediaViewport>
  )
}

/** Group photos inside a bounded media frame. The centered layout keeps a narrow trailing preview. */
export function MediaMosaic({
  primary,
  secondary,
  tertiary,
  gap = 2,
  layout = 'leading',
  trailing,
  cornerRadius = 0,
  columnWeights,
}: {
  primary: ReactNode
  secondary?: ReactNode
  tertiary?: ReactNode
  gap?: number
  layout?: 'leading' | 'centered'
  trailing?: ReactNode
  cornerRadius?: number
  columnWeights?: { primary?: number; supporting?: number; trailing?: number }
}) {
  const centered = layout === 'centered'
  const cell = { ...fill, borderRadius: cornerRadius }
  const supporting = (secondary != null || tertiary != null) && (
    <View
      style={{
        position: 'relative',
        flex: columnWeights?.supporting ?? (centered ? 2 : 1),
        minWidth: 0,
        gap,
      }}
    >
      {secondary != null && <View style={cell}>{secondary}</View>}
      {tertiary != null && <View style={cell}>{tertiary}</View>}
    </View>
  )
  const previews = centered ? Children.toArray(trailing) : []
  return (
    <View style={{ flex: 1, flexDirection: 'row', gap }}>
      {centered && supporting}
      <View style={{ ...cell, flex: columnWeights?.primary ?? 2, minWidth: 0 }}>
        {primary}
      </View>
      {!centered && supporting}
      {previews.length > 0 && (
        <View style={{ flex: columnWeights?.trailing ?? 0.8, minWidth: 0, gap }}>
          {previews.map((preview, index) => (
            <View key={index} style={cell}>
              {preview}
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

/** Bound expanded native hit regions to each row, including its share of the inter-row space. */
export function DisclosureRows({
  children,
  spacing = 4,
  rowSpacing,
  wrap = false,
}: {
  children: ReactNode
  spacing?: number
  /** Vertical gap for wrapped lines when each action already reserves a full touch target. */
  rowSpacing?: number
  /** Allow complete actions to share a line when there is room for their touch targets. */
  wrap?: boolean
}) {
  return (
    <View
      style={
        wrap
          ? {
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: spacing,
              ...(rowSpacing != null && { rowGap: rowSpacing }),
              alignItems: 'center',
            }
          : undefined
      }
    >
      {Children.map(children, (child) => (
        <View
          collapsable={false}
          style={
            wrap
              ? { overflow: 'hidden', maxWidth: '100%' }
              : { overflow: 'hidden', paddingVertical: halfExtent(spacing) }
          }
        >
          {child}
        </View>
      ))}
    </View>
  )
}
