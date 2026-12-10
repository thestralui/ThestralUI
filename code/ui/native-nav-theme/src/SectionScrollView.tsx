import { halfExtent } from './navigationMetrics'
import {
  Children,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { Platform, ScrollView, useVoiceOver, View } from './navigationPrimitives'
import { SafeAreaProvider, SafeAreaView } from './navigationSafeArea'

type Section = { id: string; body: ReactNode }

export interface SectionScrollViewProps {
  hero: ReactNode
  sections: readonly Section[]
  renderTabs: (selected: number, reveal: (index: number) => void) => ReactNode
  /** The chrome floats over the media and reserves space once it reaches the media edge. */
  renderHeader?: (compact: boolean) => ReactNode
  mediaHeight?: number
  /** Reading distance below the sticky tabs, in points or as a percentage of the scroll viewport. */
  activationOffset?: number | `${number}%`
  footer?: ReactNode
  animated?: boolean
  testID?: string
}

const fill = { position: 'relative', flex: 1, minHeight: 0, overflow: 'hidden' } as const
const fixed = { position: 'absolute', left: 0, right: 0 } as const
const iosMedia = Platform.OS === 'ios'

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
  hero,
  sections,
  renderTabs,
  renderHeader,
  mediaHeight = 0,
  activationOffset = 0,
  footer,
  animated = true,
  testID,
}: SectionScrollViewProps) {
  const [scrollHost, setScrollHost] = useState<{
    scrollTo: (position: { y: number; animated: boolean }) => void
  } | null>(null)
  const [anchors, setAnchors] = useState<ReadonlyMap<string, number>>(() => new Map())
  const [heroHeight, setHeroHeight] = useState(0)
  const [tabHeight, setTabHeight] = useState(0)
  const [headerHeight, setHeaderHeight] = useState(0)
  const [position, setPosition] = useState({ y: 0, viewport: 0, contentHeight: 0 })
  const trailing = useScrollFooter(footer)
  const visibleHeight = Math.max(0, position.viewport - trailing.bottom)
  const compact = position.y + headerHeight >= mediaHeight
  const top = compact ? headerHeight : 0
  const pinned = position.y + top >= heroHeight
  const inset = top + (pinned ? tabHeight : 0)
  const tabsTop = Math.max(top, heroHeight - position.y)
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

  function reveal(index: number) {
    const anchor = anchors.get(sections[index]?.id)
    if (anchor !== undefined) {
      scrollHost?.scrollTo({
        y: Math.max(0, anchor - tabHeight - headerHeight),
        animated,
      })
    }
  }

  return (
    <View style={fill}>
      <View style={fill}>
        <ScrollView
          ref={setScrollHost}
          testID={testID}
          style={{ flex: 1, marginTop: inset }}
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
            <View onLayout={(event) => setHeroHeight(event.nativeEvent.layout.height)}>
              {hero}
            </View>
            <View style={{ height: tabHeight }} />
            {sections.map((section) => (
              <View
                key={section.id}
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
          </View>
        </ScrollView>
        <View
          style={[fixed, { top: tabsTop }]}
          onLayout={(event) => setTabHeight(event.nativeEvent.layout.height)}
        >
          {renderTabs(selected, reveal)}
        </View>
        {renderHeader && (
          <View
            pointerEvents="box-none"
            style={[fixed, { top: 0 }]}
            onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}
          >
            {renderHeader(compact)}
          </View>
        )}
      </View>
      {trailing.footer}
    </View>
  )
}

export interface CollapsingMediaScrollViewProps {
  media: ReactNode
  mediaHeight: number
  controls?: ReactNode
  handle?: ReactNode
  renderHeader: (compact: boolean) => ReactNode
  footer?: ReactNode
  children: ReactNode
  testID?: string
}

const MediaViewport = iosMedia ? SafeAreaProvider : View
const MediaControlBounds = iosMedia ? SafeAreaView : View
const mediaControlEdges = ['left', 'right'] as const

/** The card travels over a fixed media plane. Its handle pins just below the measured
 * navigation bar and the footer has its own space even when text size changes. */
export function CollapsingMediaScrollView({
  media,
  mediaHeight,
  controls,
  handle,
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
  const voiceOver = useVoiceOver()
  const controlsCovered =
    !voiceOver && controlHeight > 0 && controlOffset >= controlHeight
  const visibleMediaHeight = Math.min(mediaHeight, viewportHeight ?? mediaHeight)
  const readableHeight =
    viewportHeight === undefined ? mediaHeight : viewportHeight - trailing.bottom
  const cover = Math.max(0, Math.min(visibleMediaHeight, readableHeight) - headerHeight)
  const scrollY = useRef(0)
  const updateChrome = useCallback(
    (y: number) => {
      setCompact(y >= cover && y > 0)
      // VoiceOver scrolls to its next element. Keep that element in the scrolling
      // content so its identity survives the handoff from the media to the details.
      setControlOffset(voiceOver ? 0 : Math.min(controlHeight, y))
    },
    [cover, controlHeight, voiceOver]
  )
  useLayoutEffect(() => {
    // A window or type-size change can move the media edge without a scroll event.
    updateChrome(scrollY.current)
  }, [updateChrome])
  return (
    <MediaViewport style={fill}>
      <View
        style={fill}
        onLayout={(event) => setViewportHeight(event.nativeEvent.layout.height)}
      >
        <View
          pointerEvents="none"
          accessible={false}
          style={[fixed, { top: 0, height: visibleMediaHeight }]}
        >
          {media}
        </View>
        <ScrollView
          testID={testID}
          style={{ flex: 1, marginTop: headerHeight }}
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          {...trailing.scrollInsets}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          stickyHeaderIndices={handle ? [1] : undefined}
          onScroll={({ nativeEvent }) => {
            scrollY.current = nativeEvent.contentOffset.y
            updateChrome(scrollY.current)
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
                  if (height > 0) setControlHeight(height)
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
          {children}
        </ScrollView>
        <View
          pointerEvents="box-none"
          style={[fixed, { top: 0 }]}
          onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}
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
}: {
  children: ReactNode
  spacing?: number
}) {
  return (
    <View>
      {Children.map(children, (child) => (
        <View
          collapsable={false}
          style={{ overflow: 'hidden', paddingVertical: halfExtent(spacing) }}
        >
          {child}
        </View>
      ))}
    </View>
  )
}
