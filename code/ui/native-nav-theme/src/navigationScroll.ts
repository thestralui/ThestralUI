import { useRef, type RefObject } from 'react'
import type { ScrollViewProps } from 'react-native'

/** Combine physical overlay clearance with the insets already applied by the caller and UIKit. */
export function scrollViewportForOverlay(
  {
    contentInset,
    scrollIndicatorInsets,
    automaticallyAdjustsScrollIndicatorInsets,
  }: ScrollViewProps,
  overlay: number,
  automaticBottom = 0,
  keyboard = 0
) {
  // A docked keyboard owns its part of the window; floating chrome stays inside the viewport.
  const markerStyle = keyboard ? { flex: 1, marginBottom: keyboard } : { flex: 1 }
  const clearance = Math.max(0, overlay - keyboard)
  if (!clearance) return { markerStyle }
  const bottom = Math.max(0, clearance - automaticBottom)
  const indicator =
    automaticallyAdjustsScrollIndicatorInsets === false ? clearance : bottom
  return {
    markerStyle,
    scrollProps: {
      contentInset: {
        ...contentInset,
        bottom: Math.max(contentInset?.bottom ?? 0, bottom),
      },
      scrollIndicatorInsets: {
        ...scrollIndicatorInsets,
        bottom: Math.max(scrollIndicatorInsets?.bottom ?? 0, indicator),
      },
    },
  }
}

type ScrollTarget = { scrollTo(options: { y: number; animated: boolean }): void }
type ScrollEvent = { nativeEvent: { contentOffset: { x: number; y: number } } }

export function createNavigationScrollHook(systemHeader: boolean) {
  return function useNavigationScrollToTop(
    scrollRef: RefObject<ScrollTarget | null>,
    headerHeight = 0,
    onScrollOffset?: (y: number) => void
  ) {
    const expandedTop = useRef(0)
    const draggingStarted = useRef(false)

    function observeTop({ nativeEvent: { contentOffset } }: ScrollEvent) {
      if (systemHeader && !draggingStarted.current && contentOffset.x === 0) {
        expandedTop.current = Math.min(
          expandedTop.current,
          contentOffset.y,
          -headerHeight
        )
      }
    }

    return {
      scrollViewProps: {
        contentInsetAdjustmentBehavior: 'automatic' as const,
        scrollToOverflowEnabled: systemHeader,
        onScrollBeginDrag(event: ScrollEvent) {
          // The offset at touch-down includes the expanded title, before elastic scrolling.
          observeTop(event)
          draggingStarted.current = true
        },
        onScroll(event: ScrollEvent) {
          observeTop(event)
          onScrollOffset?.(event.nativeEvent.contentOffset.y)
        },
      },
      scrollToTop(animated = true) {
        const y = systemHeader ? Math.min(-headerHeight, expandedTop.current) : 0
        scrollRef.current?.scrollTo({ y, animated })
      },
    }
  }
}
