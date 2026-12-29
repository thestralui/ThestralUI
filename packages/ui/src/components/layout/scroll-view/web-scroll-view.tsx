import { useScrollHost, observeScrollPages } from '../../../runtime/ports/scroll-host'
import { View as ThestralUIView, type ViewProps } from '../../../styling/View'
import { useEvent } from '../../../runtime/event'
import { useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { type RNViewProps } from '../../../styling/types/RNExclusiveTypes'
import { type StackNonStyleProps, type StylePiece } from '../../../styling/types/types'
import type { ScrollViewProps as NativeScrollViewProps } from '../../../styling/types/native'
import * as React from 'react'

// loosely typed to map the react-native ScrollView prop surface onto a
// thestralui View without fighting the strict styled-view prop types.
const View = ThestralUIView as any

function pageOffset(index: number) {
  return `${index * 100}%`
}

// clean-room web ScrollView: an overflow-scrolling thestralui View that maps the
// subset of the react-native ScrollView API that thestralui + its consumers use.
// this replaces the previous dependency on react-native (aliased to
// react-native-web-lite) so @thestralui/scroll-view no longer pulls react-native
// into web bundles. the native implementation lives in ScrollView.native.tsx.

export interface ScrollViewMethods {
  getScrollResponder: () => any
  getScrollableNode: () => React.ComponentRef<'span'>
  getInnerViewNode: () => React.ComponentRef<'span'>
  getInnerViewRef: () => React.ComponentRef<'span'>
  getNativeScrollRef: () => React.ComponentRef<'span'>
  scrollTo: (options?: { x?: number; y?: number; animated?: boolean }) => void
  scrollToEnd: (options?: { animated?: boolean }) => void
  flashScrollIndicators: () => void
}

export type ScrollViewRef = React.ComponentRef<'span'> & ScrollViewMethods

export type WebScrollEvent = {
  nativeEvent: {
    contentOffset: { x: number; y: number }
    contentSize: { width: number; height: number }
    layoutMeasurement: { width: number; height: number }
  }
  timeStamp: number
  /** Present on dispatched events. Older caller-created snapshots can omit it. */
  persist?(): void
}

// native consumers receive native events; web exposes their common scroll payload.
// like React's event handlers, allow callbacks typed for their own platform.
export type WebScrollEventHandler = { onScroll(event: WebScrollEvent): void }['onScroll']

export type WebScrollViewProps = Omit<StackNonStyleProps, 'onScroll' | 'style'> &
  RNViewProps &
  Omit<
    NativeScrollViewProps,
    | keyof StackNonStyleProps
    | 'pointerEvents'
    | keyof RNViewProps
    | 'style'
    | 'contentContainerStyle'
    | 'refreshControl'
    | 'keyboardShouldPersistTaps'
    | 'onScroll'
    | 'onScrollToTop'
    | 'onScrollBeginDrag'
    | 'onScrollEndDrag'
    | 'onMomentumScrollBegin'
    | 'onMomentumScrollEnd'
  > & {
    pointerEvents?: ViewProps['pointerEvents']
    style?: StackNonStyleProps['style']
    contentContainerStyle?: StylePiece | StackNonStyleProps['style']
    refreshControl?: React.ReactElement<{ style?: StackNonStyleProps['style'] }>
    keyboardShouldPersistTaps?: boolean | 'always' | 'never' | 'handled'
    onScroll?: WebScrollEventHandler
    onScrollToTop?: WebScrollEventHandler
    onScrollBeginDrag?: WebScrollEventHandler
    onScrollEndDrag?: WebScrollEventHandler
    onMomentumScrollBegin?: WebScrollEventHandler
    onMomentumScrollEnd?: WebScrollEventHandler
  }

function resolveStyles(...inputs: any[]) {
  return inputs.flat(Infinity).filter(Boolean)
}

function joinClassNames(...parts: (string | undefined | false)[]): string | undefined {
  const joined = parts.filter(Boolean).join(' ').trim()
  return joined || undefined
}

const styles = {
  baseVertical: {
    flexDirection: 'column',
    overflowX: 'hidden',
    overflowY: 'auto',
  },
  baseHorizontal: {
    flexDirection: 'row',
    overflowX: 'auto',
    overflowY: 'hidden',
  },
  contentContainerHorizontal: {
    flexDirection: 'row',
  },
  contentContainerCenterContent: {
    justifyContent: 'center',
    flexGrow: 1,
  },
  stickyHeader: {
    position: 'sticky',
    top: 0,
    zIndex: 10,
  },
  pagingEnabledHorizontal: {
    position: 'relative',
    scrollSnapType: 'x mandatory',
  },
  pagingEnabledVertical: {
    position: 'relative',
    scrollSnapType: 'y mandatory',
  },
  scrollDisabled: {
    overflowX: 'hidden',
    overflowY: 'hidden',
  },
} as const

// These native options have no corresponding DOM attribute or browser event.
const nativeScrollProps = new Set<string>([
  'StickyHeaderComponent',
  'alwaysBounceHorizontal',
  'alwaysBounceVertical',
  'automaticallyAdjustContentInsets',
  'automaticallyAdjustKeyboardInsets',
  'automaticallyAdjustsScrollIndicatorInsets',
  'bounces',
  'bouncesZoom',
  'canCancelContentTouches',
  'contentInset',
  'contentInsetAdjustmentBehavior',
  'contentOffset',
  'decelerationRate',
  'directionalLockEnabled',
  'disableIntervalMomentum',
  'disableScrollViewPanResponder',
  'endFillColor',
  'experimental_endDraggingSensitivityMultiplier',
  'fadingEdgeLength',
  'indicatorStyle',
  'innerViewRef',
  'invertStickyHeaders',
  'keyboardDismissMode',
  'keyboardShouldPersistTaps',
  'maintainVisibleContentPosition',
  'maximumZoomScale',
  'minimumZoomScale',
  'nestedScrollEnabled',
  'onKeyboardDidHide',
  'onKeyboardDidShow',
  'onKeyboardWillHide',
  'onKeyboardWillShow',
  'onMomentumScrollBegin',
  'onMomentumScrollEnd',
  'onScrollBeginDrag',
  'onScrollEndDrag',
  'onScrollToTop',
  'overScrollMode',
  'persistentScrollbar',
  'pinchGestureEnabled',
  'removeClippedSubviews',
  'scrollIndicatorInsets',
  'scrollPerfTag',
  'scrollToOverflowEnabled',
  'scrollViewRef',
  'scrollsChildToFocus',
  'scrollsToTop',
  'snapToAlignment',
  'snapToEnd',
  'snapToInterval',
  'snapToOffsets',
  'snapToStart',
  'stickyHeaderHiddenOnScroll',
  'zoomScale',
] satisfies (keyof WebScrollViewProps)[])

export const WebScrollView = createWebScrollView()
function createWebScrollView() {
  const WebScrollView = React.forwardRef<ScrollViewRef, WebScrollViewProps>(
    (props, forwardedRef) => {
      const {
        children,
        contentContainerStyle,
        horizontal,
        onContentSizeChange,
        onScroll,
        refreshControl,
        stickyHeaderIndices,
        pagingEnabled,
        centerContent,
        scrollEnabled = true,
        scrollEventThrottle = 0,
        showsHorizontalScrollIndicator,
        showsVerticalScrollIndicator,
        style,
        ...rest
      } = props

      for (const key of Object.keys(rest)) {
        if (nativeScrollProps.has(key)) delete rest[key as keyof typeof rest]
      }

      const emitScroll = useEvent((event: WebScrollEvent) => onScroll?.(event))
      const { scrollNodeRef, innerViewRef, setScrollNodeRef, handleScroll } =
        useScrollHost(
          forwardedRef,
          horizontal,
          scrollEventThrottle,
          onScroll ? emitScroll : undefined
        )
      const [pageCount, setPageCount] = React.useState(0)
      useIsomorphicLayoutEffect(() => {
        const node: React.ComponentRef<'span'> | null = scrollNodeRef.current
        const content: React.ComponentRef<'span'> | null = innerViewRef.current
        const trackFocus = scrollEnabled && rest.tabIndex == null
        if (!node || !content || (!trackFocus && !pagingEnabled)) return
        return observeScrollPages(
          node,
          content,
          trackFocus,
          horizontal,
          pagingEnabled,
          setPageCount
        )
      }, [horizontal, scrollEnabled, rest.tabIndex, pagingEnabled])

      const lastContentSize = React.useRef<{ width: number; height: number } | null>(null)
      const tracksContentSize = !!onContentSizeChange
      useIsomorphicLayoutEffect(() => {
        if (!tracksContentSize) lastContentSize.current = null
      }, [tracksContentSize])
      const handleContentLayout = onContentSizeChange
        ? (e: any) => {
            const { width, height } = e.nativeEvent.layout
            const previous = lastContentSize.current
            if (previous && previous.width === width && previous.height === height) return
            lastContentSize.current = { width, height }
            onContentSizeChange(width, height)
          }
        : undefined

      const hasStickyHeaderIndices = !horizontal && Array.isArray(stickyHeaderIndices)
      const renderedChildren = hasStickyHeaderIndices
        ? React.Children.toArray(children).map((child, i) =>
            stickyHeaderIndices.includes(i) ? (
              <View
                key={React.isValidElement(child) ? child.key : i}
                style={styles.stickyHeader}
              >
                {child}
              </View>
            ) : (
              child
            )
          )
        : children

      // CSS scroll snapping needs one anchor per viewport, independent of the
      // number, size or identity of the rows. Keep the anchors out of layout.
      const pages =
        pagingEnabled &&
        Array.from({ length: pageCount }, (_, index) => (
          <View
            key={index}
            aria-hidden
            style={{
              position: 'absolute',
              pointerEvents: 'none',
              scrollSnapAlign: 'start',
              width: 1,
              height: 1,
              insetInlineStart: horizontal ? pageOffset(index) : 0,
              top: horizontal ? 0 : pageOffset(index),
            }}
          />
        ))

      const contentStyle = resolveStyles(
        horizontal && styles.contentContainerHorizontal,
        centerContent && styles.contentContainerCenterContent,
        contentContainerStyle
      )
      const contentContainer = (
        <View ref={innerViewRef} onLayout={handleContentLayout} style={contentStyle}>
          {renderedChildren}
        </View>
      )

      const baseStyle = horizontal ? styles.baseHorizontal : styles.baseVertical
      const pagingEnabledStyle = horizontal
        ? styles.pagingEnabledHorizontal
        : styles.pagingEnabledVertical

      const hideHorizontalScrollbar = showsHorizontalScrollIndicator === false
      const hideVerticalScrollbar = showsVerticalScrollIndicator === false
      const extraClassName =
        (hideHorizontalScrollbar ? ' _hsb-x' : '') +
        (hideVerticalScrollbar ? ' _hsb-y' : '')

      const scrollStyle = resolveStyles(
        baseStyle,
        pagingEnabled && pagingEnabledStyle,
        style,
        !scrollEnabled && styles.scrollDisabled
      )
      return (
        <View
          {...rest}
          tabIndex={rest.tabIndex ?? (scrollEnabled ? 0 : -1)}
          className={joinClassNames(rest.className, extraClassName)}
          ref={setScrollNodeRef}
          onScroll={handleScroll}
          style={scrollStyle}
        >
          {refreshControl}
          {contentContainer}
          {pages}
        </View>
      )
    }
  )
  WebScrollView.displayName = 'ScrollView'
  return WebScrollView
}
