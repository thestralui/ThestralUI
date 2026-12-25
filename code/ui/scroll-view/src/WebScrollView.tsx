import {
  View as ThestralUIView,
  useEvent,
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

function normalizeScrollEvent(e: any) {
  const target = e.target
  return {
    nativeEvent: {
      contentOffset: {
        get x() {
          return target.scrollLeft
        },
        get y() {
          return target.scrollTop
        },
      },
      contentSize: {
        get height() {
          return target.scrollHeight
        },
        get width() {
          return target.scrollWidth
        },
      },
      layoutMeasurement: {
        get height() {
          return target.offsetHeight
        },
        get width() {
          return target.offsetWidth
        },
      },
    },
    timeStamp: Date.now(),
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
    scrollSnapType: 'x mandatory',
  },
  pagingEnabledVertical: {
    scrollSnapType: 'y mandatory',
  },
  pagingEnabledChild: {
    scrollSnapAlign: 'start',
  },
  scrollDisabled: {
    overflowX: 'hidden',
    overflowY: 'hidden',
    touchAction: 'none',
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
    const scrollRef = React.useRef<{
      timer?: ReturnType<typeof setTimeout>
      lastTick: number
    }>({
      lastTick: 0,
    })
    const emitScroll = useEvent((event: any) => onScroll?.(normalizeScrollEvent(event)))
    const tracksScroll = !!onScroll
    React.useEffect(() => {
      const scroll = scrollRef.current
      return () => {
        clearTimeout(scroll.timer)
        scroll.timer = undefined
      }
    }, [tracksScroll])

    const setScrollNodeRef = React.useCallback(
      (node: any) => {
        const scrollTo = (options?: { x?: number; y?: number; animated?: boolean }) => {
          const node = scrollNodeRef.current
          if (node == null) return
          const { x = 0, y = 0, animated = true } = options || {}
          if (typeof node.scroll === 'function') {
            node.scroll({ top: y, left: x, behavior: animated ? 'smooth' : 'auto' })
          } else {
            node.scrollLeft = x
            node.scrollTop = y
          }
        }

        const scrollToEnd = (options?: { animated?: boolean }) => {
          const node = scrollNodeRef.current
          if (node == null) return
          const animated = (options && options.animated) !== false
          const rtl = horizontal && getComputedStyle(node).direction === 'rtl'
          const x = horizontal ? node.scrollWidth * (rtl ? -1 : 1) : 0
          const y = horizontal ? 0 : node.scrollHeight
          scrollTo({ x, y, animated })
        }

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
      [forwardedRef, horizontal]
    )

    function handleScroll(e: any) {
      e.stopPropagation()
      if (!tracksScroll || e.target !== scrollNodeRef.current) return
      const scroll = scrollRef.current
      const first = scroll.timer === undefined
      clearTimeout(scroll.timer)
      scroll.timer = setTimeout(() => {
        scroll.timer = undefined
        emitScroll(e)
      }, 100)
      const now = Date.now()
      if (
        first ||
        (scrollEventThrottle > 0 && now - scroll.lastTick >= scrollEventThrottle)
      ) {
        scroll.lastTick = now
        emitScroll(e)
      }
    }

    const handleContentLayout = onContentSizeChange
      ? (e: any) => {
          const { width, height } = e.nativeEvent.layout
          onContentSizeChange(width, height)
        }
      : undefined

    const hasStickyHeaderIndices = !horizontal && Array.isArray(stickyHeaderIndices)
    const renderedChildren =
      hasStickyHeaderIndices || pagingEnabled
        ? React.Children.map(children, (child, i) => {
            const isSticky = hasStickyHeaderIndices && stickyHeaderIndices.indexOf(i) > -1
            if (child != null && (isSticky || pagingEnabled)) {
              const resolvedStyle = resolveStyles(
                isSticky && styles.stickyHeader,
                pagingEnabled && styles.pagingEnabledChild
              )
              return <View style={resolvedStyle}>{child}</View>
            }
            return child
          })
        : children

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
    const scrollView = (
      <View
        {...rest}
        tabIndex={rest.tabIndex ?? (scrollEnabled ? 0 : undefined)}
        className={joinClassNames(rest.className, extraClassName)}
        ref={setScrollNodeRef}
        onScroll={handleScroll}
        style={scrollStyle}
      >
        {contentContainer}
      </View>
    )

    if (refreshControl) {
      const refreshStyle = resolveStyles({ flexGrow: 1, flexShrink: 1 }, baseStyle, style)
      return React.cloneElement(
        refreshControl,
        {
          style: refreshStyle,
        },
        scrollView
      )
    }

    return scrollView
  }
)

WebScrollView.displayName = 'ScrollView'
