import {
  View as ThestralUIView,
  useEvent,
  useIsomorphicLayoutEffect,
  setRef,
  type RNViewProps,
  type StackNonStyleProps,
  type ViewProps,
  type StylePiece,
} from '@thestralui/web'
import type { ScrollViewProps as NativeScrollViewProps } from '@thestralui/react-native-types'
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
  getScrollableNode: () => HTMLElement
  getInnerViewNode: () => HTMLElement
  getInnerViewRef: () => HTMLElement
  getNativeScrollRef: () => HTMLElement
  scrollTo: (options?: { x?: number; y?: number; animated?: boolean }) => void
  scrollToEnd: (options?: { animated?: boolean }) => void
  flashScrollIndicators: () => void
}

export type ScrollViewRef = HTMLElement & ScrollViewMethods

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

function logicalX(node: HTMLElement, offset: number) {
  if (!offset) return 0
  return node.ownerDocument.defaultView?.getComputedStyle(node).direction === 'rtl'
    ? -offset
    : offset
}

function normalizeScrollEvent(e: React.UIEvent<HTMLElement>) {
  const target = e.currentTarget
  return {
    nativeEvent: {
      contentOffset: {
        x: logicalX(target, target.scrollLeft),
        y: target.scrollTop,
      },
      contentSize: { width: target.scrollWidth, height: target.scrollHeight },
      layoutMeasurement: { width: target.clientWidth, height: target.clientHeight },
    },
    timeStamp: e.timeStamp,
    // The values are copied during dispatch and are already safe to retain.
    persist() {},
  }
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

export const WebScrollView = React.forwardRef<ScrollViewRef, WebScrollViewProps>(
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

    const scrollNodeRef = React.useRef<any>(null)
    const innerViewRef = React.useRef<any>(null)
    const [pageCount, setPageCount] = React.useState(0)
    useIsomorphicLayoutEffect(() => {
      const node: HTMLElement | null = scrollNodeRef.current
      const content: HTMLElement | null = innerViewRef.current
      const trackFocus = scrollEnabled && rest.tabIndex == null
      if (!node || !content || (!trackFocus && !pagingEnabled)) return
      const measure = () => {
        const viewport = horizontal ? node.clientWidth : node.clientHeight
        if (!viewport) return
        // The old snap anchors can extend beyond the new content after a list
        // shrinks. Measuring the scrollport would count those obsolete pages.
        const extent = pagingEnabled
          ? pageExtent(node, content, horizontal)
          : horizontal
            ? node.scrollWidth
            : node.scrollHeight
        if (trackFocus) node.tabIndex = extent > viewport ? 0 : -1
        if (pagingEnabled) setPageCount(Math.ceil(extent / viewport))
      }
      measure()
      const Observer = node.ownerDocument.defaultView?.ResizeObserver
      if (!Observer) return
      const observer = new Observer(measure)
      observer.observe(node)
      observer.observe(content)
      return () => observer.disconnect()
    }, [horizontal, scrollEnabled, rest.tabIndex, pagingEnabled])

    const scrollRef = React.useRef<{
      timer?: ReturnType<typeof setTimeout>
      lastTick: number
    }>({
      lastTick: 0,
    })
    const emitScroll = useEvent((event: WebScrollEvent) => onScroll?.(event))
    const tracksScroll = !!onScroll
    React.useEffect(() => {
      const scroll = scrollRef.current
      return () => {
        clearTimeout(scroll.timer)
        scroll.timer = undefined
      }
    }, [tracksScroll])

    const scrollTo = React.useCallback(
      (
        options?:
          | number
          | (ScrollToOptions & { x?: number; y?: number; animated?: boolean }),
        top?: number
      ) => {
        const node = scrollNodeRef.current
        if (node == null) return
        // The ref is also a DOM element. Preserve both standard overloads and
        // their physical coordinates when augmenting it with native methods.
        if (typeof options === 'number') return node.scroll(options, top)
        if (options && ('top' in options || 'left' in options || 'behavior' in options)) {
          return node.scroll(options)
        }
        const { x: offset = 0, y = 0, animated = true } = options || {}
        const x = logicalX(node, offset)
        if (typeof node.scroll === 'function') {
          const reduceMotion = node.ownerDocument.defaultView?.matchMedia?.(
            '(prefers-reduced-motion: reduce)'
          ).matches
          node.scroll({
            top: y,
            left: x,
            behavior: reduceMotion ? 'instant' : animated ? 'smooth' : 'auto',
          })
        } else {
          node.scrollLeft = x
          node.scrollTop = y
        }
      },
      []
    )

    const scrollToEnd = React.useCallback(
      (options?: { animated?: boolean }) => {
        const node = scrollNodeRef.current
        if (node == null) return
        const animated = (options && options.animated) !== false
        const x = horizontal ? node.scrollWidth : 0
        const y = horizontal ? 0 : node.scrollHeight
        scrollTo({ x, y, animated })
      },
      [horizontal, scrollTo]
    )

    const setScrollNodeRef = React.useCallback(
      (node: any) => {
        scrollNodeRef.current = node
        if (node != null) {
          node.getScrollResponder = () => node
          node.getScrollableNode = () => node
          node.getInnerViewNode = () => innerViewRef.current
          node.getInnerViewRef = () => innerViewRef.current
          node.getNativeScrollRef = () => node
          node.scrollTo = scrollTo
          node.scrollToEnd = scrollToEnd
          node.flashScrollIndicators = () => {}
        }
        setRef(forwardedRef, node)
      },
      [forwardedRef, scrollTo, scrollToEnd]
    )

    function handleScroll(e: React.UIEvent<HTMLElement>) {
      e.stopPropagation()
      if (!tracksScroll || e.target !== scrollNodeRef.current) return
      const scroll = scrollRef.current
      const event = normalizeScrollEvent(e)
      const first = scroll.timer === undefined
      clearTimeout(scroll.timer)
      scroll.timer = setTimeout(() => {
        scroll.timer = undefined
        emitScroll(event)
      }, 100)
      const now = Date.now()
      if (
        first ||
        (scrollEventThrottle > 0 && now - scroll.lastTick >= scrollEventThrottle)
      ) {
        scroll.lastTick = now
        emitScroll(event)
      }
    }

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

function pageExtent(node: HTMLElement, content: HTMLElement, horizontal = false) {
  const view = node.ownerDocument.defaultView!
  const portStyle = view.getComputedStyle(node)
  const contentStyle = view.getComputedStyle(content)
  if (horizontal) {
    const start =
      portStyle.direction === 'rtl'
        ? node.clientWidth - content.offsetLeft - content.offsetWidth
        : content.offsetLeft
    return (
      start +
      Math.max(content.offsetWidth, content.scrollWidth) +
      parseFloat(contentStyle.marginInlineEnd) +
      parseFloat(portStyle.paddingInlineEnd)
    )
  }
  return (
    content.offsetTop +
    Math.max(content.offsetHeight, content.scrollHeight) +
    parseFloat(contentStyle.marginBottom) +
    parseFloat(portStyle.paddingBottom)
  )
}
