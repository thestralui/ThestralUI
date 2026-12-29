import { hostComponent } from '../host-component'
import * as React from 'react'

import { View as LiteView } from '../View/index'

const View = LiteView as any

export type { ScrollViewMethods, ScrollViewRef } from './types'
import type { ScrollViewRef } from './types'

import { compatScrollEvent, useScrollHost } from './scroll-host'

// thestralui hands styled(non-thestralui) bases react-native-web style objects: real
// style values are plain keys, resolved atomic styles arrive as { $$css: true,
// className: className } maps. split those apart so classNames land on className
// and only real values land on style (merging them poisons the whole object as a
// className map). arrays are flattened recursively.
function resolveStyles(...inputs: any[]): { style: any; className: string } {
  const style: any = {}
  const classNames: string[] = []
  const walk = (s: any) => {
    if (!s) return
    if (Array.isArray(s)) {
      for (const item of s) walk(item)
      return
    }
    if (s.$$css) {
      for (const k in s) {
        if (k !== '$$css') classNames.push(s[k])
      }
    } else {
      Object.assign(style, s)
    }
  }
  for (const input of inputs) walk(input)
  return { style, className: classNames.join(' ') }
}

function joinClassNames(...parts: (string | undefined | false)[]): string | undefined {
  const joined = parts.filter(Boolean).join(' ').trim()
  return joined || undefined
}

const commonStyle = {
  flexGrow: 1,
  flexShrink: 1,
} as const

const styles = {
  baseVertical: {
    ...commonStyle,
    flexDirection: 'column',
    overflowX: 'hidden',
    overflowY: 'auto',
  },
  baseHorizontal: {
    ...commonStyle,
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

// React Native-only options must not be forwarded as DOM attributes.
const nativeScrollProps = [
  'keyboardShouldPersistTaps',
  'keyboardDismissMode',
  'contentOffset',
  'contentInset',
  'contentInsetAdjustmentBehavior',
  'decelerationRate',
  'directionalLockEnabled',
  'disableIntervalMomentum',
  'disableScrollViewPanResponder',
  'endFillColor',
  'fadingEdgeLength',
  'indicatorStyle',
  'invertStickyHeaders',
  'maintainVisibleContentPosition',
  'maximumZoomScale',
  'minimumZoomScale',
  'nestedScrollEnabled',
  'onScrollToTop',
  'overScrollMode',
  'pinchGestureEnabled',
  'removeClippedSubviews',
  'scrollIndicatorInsets',
  'scrollPerfTag',
  'scrollToOverflowEnabled',
  'snapToAlignment',
  'snapToEnd',
  'snapToInterval',
  'snapToOffsets',
  'snapToStart',
  'bounces',
] as const

export const WebScrollView = hostComponent(
  React.forwardRef<ScrollViewRef, any>((props, forwardedRef) => {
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

    // thestralui treats this styled base as a react-native component, so it hands
    // data-* attributes down as a `dataSet` map (the react-native-web convention).
    // @thestralui/web's View doesn't expand that back, so do it here to keep
    // data-testid and friends on the DOM node.
    const { dataSet, ...domRest } = rest as any
    for (const prop of nativeScrollProps) delete domRest[prop]
    const dataAttrs: Record<string, any> = {}
    if (dataSet) {
      for (const key in dataSet) {
        dataAttrs[`data-${key}`] = dataSet[key]
      }
    }

    const { innerViewRef, setScrollNodeRef, handleScroll } = useScrollHost(
      forwardedRef,
      horizontal,
      scrollEventThrottle,
      onScroll,
      compatScrollEvent
    )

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
              const resolved = resolveStyles(
                isSticky && styles.stickyHeader,
                pagingEnabled && styles.pagingEnabledChild
              )
              return (
                <View
                  style={resolved.style}
                  className={joinClassNames(resolved.className)}
                >
                  {child}
                </View>
              )
            }
            return child
          })
        : children

    const contentResolved = resolveStyles(
      horizontal && styles.contentContainerHorizontal,
      centerContent && styles.contentContainerCenterContent,
      contentContainerStyle
    )
    const contentContainer = (
      <View
        ref={innerViewRef}
        onLayout={handleContentLayout}
        style={contentResolved.style}
        className={joinClassNames(contentResolved.className)}
      >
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

    const scrollResolved = resolveStyles(
      baseStyle,
      pagingEnabled && pagingEnabledStyle,
      style,
      !scrollEnabled && styles.scrollDisabled
    )
    const scrollView = (
      <View
        {...domRest}
        {...dataAttrs}
        className={joinClassNames(
          domRest.className,
          scrollResolved.className,
          extraClassName
        )}
        ref={setScrollNodeRef}
        onScroll={handleScroll}
        style={scrollResolved.style}
      >
        {contentContainer}
      </View>
    )

    if (refreshControl) {
      const refreshResolved = resolveStyles(baseStyle, style)
      return React.cloneElement(
        refreshControl,
        {
          style: refreshResolved.style,
          className: joinClassNames(refreshResolved.className),
        },
        scrollView
      )
    }

    return scrollView
  }),
  { displayName: 'ScrollView' }
)
