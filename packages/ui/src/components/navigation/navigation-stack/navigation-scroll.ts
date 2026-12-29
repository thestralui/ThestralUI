import { ThestralUIProvider as renderer } from '../../../runtime/ports/component-host'
import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Platform } from './navigation-primitives'
import {
  scrollGroupAdjustment,
  scrollRowOffsets,
  type ScrollGroups,
} from './navigation-scroll-groups'
import type { ScrollViewProps } from '../../../styling/ports/native-host'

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

type ScrollTarget = {
  scrollTo(options: { y: number; animated: boolean }): void
  readonly scrollTop?: number
  getBoundingClientRect?: () => { top: number; height: number }
}
type ScrollEvent = { nativeEvent: { contentOffset: { x: number; y: number } } }

export function createNavigationScrollHook(useSystemHeader: boolean) {
  return function useNavigationScrollToTop(
    scrollRef: RefObject<ScrollTarget | null>,
    headerHeight = 0,
    onScrollOffset?: (y: number) => void,
    /** On Android, finish a drag with the entering group in view.
     * Use 'rows' for consecutive, fully measured rows without separate paging. */
    alignGroups?: 'animated' | 'immediate' | 'rows'
  ) {
    const systemHeader = useSystemHeader && Platform.OS === 'ios'
    const expandedTop = useRef(0)
    const draggingStarted = useRef(false)
    const align = Platform.OS === 'android' && !!alignGroups
    const scrollGroups = useMemo<ScrollGroups | null>(
      () => (align ? new Set() : null),
      [align]
    )
    const [rowOffsets, setRowOffsets] = useState<number[]>()
    const dragOrigin = useRef<{ host: ScrollTarget; y: number } | undefined>(undefined)

    const offset = useRef(0)
    const insetFrame = useRef<number | undefined>(undefined)
    function cancelInset() {
      if (insetFrame.current !== undefined) renderer.cancelFrame(insetFrame.current)
      insetFrame.current = undefined
    }
    useLayoutEffect(() => cancelInset, [scrollGroups, scrollRef])

    // A reader page action can reveal a pinned accessory without a drag or
    // momentum-end event. Wait until its native scroll and inset settle, then
    // measure once. A physical gesture always owns its own final position.
    // Use 'expand' when dismissal releases space at the end of the pane.
    function alignAfterInsetChange(direction: boolean | 'expand') {
      cancelInset()
      const host = scrollRef.current
      if (!host || !scrollGroups || dragOrigin.current) return
      const groups = scrollGroups
      let previous: number | undefined
      const settle = () => {
        insetFrame.current = undefined
        if (host !== scrollRef.current || dragOrigin.current) return
        const y = offset.current
        if (previous !== y) {
          previous = y
          insetFrame.current = renderer.requestFrame(settle)
          return
        }
        if (y <= 0) return
        const delta = scrollGroupAdjustment(host, groups, direction, y)
        if (delta) host.scrollTo({ y: Math.max(0, y + delta), animated: false })
      }
      insetFrame.current = renderer.requestFrame(settle)
    }

    function cancelDrag() {
      cancelInset()
      dragOrigin.current = undefined
      if (alignGroups === 'rows' || rowOffsets) setRowOffsets(undefined)
    }

    // A resize can disable grouped scrolling before Android sends the end
    // event. Check the committed ref as a replacement can use the same ref
    // object. Reduced motion still finishes a live drag without animating it.
    useLayoutEffect(() => {
      if (
        dragOrigin.current &&
        (!scrollGroups || dragOrigin.current.host !== scrollRef.current)
      ) {
        cancelDrag()
      }
    })
    useLayoutEffect(() => {
      if (alignGroups !== 'rows' && rowOffsets) setRowOffsets(undefined)
    }, [alignGroups, rowOffsets])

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
      scrollGroups,
      cancelDrag,
      hasActiveDrag: () => dragOrigin.current !== undefined,
      alignAfterInsetChange,
      scrollViewProps: {
        ...(scrollGroups && {
          ...(alignGroups === 'rows' &&
            rowOffsets && {
              snapToOffsets: rowOffsets,
              snapToStart: false,
              snapToEnd: false,
            }),
          onTouchStartCapture: cancelDrag,
          onMomentumScrollEnd(
            { nativeEvent: { contentOffset } }: ScrollEvent,
            // A paged drag may have a protected destination. Align groups
            // at that destination so the correction is a single native move.
            y = contentOffset.y
          ) {
            const host = scrollRef.current
            const origin = dragOrigin.current
            if (!origin) return
            cancelDrag()
            if (!host || origin.host !== host || origin.y === y) return
            const delta = scrollGroupAdjustment(host, scrollGroups, y > origin.y, y)
            if (delta || y !== contentOffset.y)
              host.scrollTo({
                y: Math.max(0, y + delta),
                animated: alignGroups !== 'immediate',
              })
          },
        }),
        contentInsetAdjustmentBehavior: 'automatic' as const,
        scrollToOverflowEnabled: systemHeader,
        onScrollBeginDrag(event: ScrollEvent) {
          cancelInset()
          // The offset at touch-down includes the expanded title, before elastic scrolling.
          observeTop(event)
          draggingStarted.current = true
          if (scrollGroups) {
            const y = event.nativeEvent.contentOffset.y
            const host = scrollRef.current
            dragOrigin.current = host ? { host, y } : undefined
            if (alignGroups === 'rows' && host) {
              setRowOffsets(scrollRowOffsets(host, scrollGroups, y))
            }
          }
        },
        onScroll(event: ScrollEvent) {
          offset.current = event.nativeEvent.contentOffset.y
          observeTop(event)
          onScrollOffset?.(event.nativeEvent.contentOffset.y)
        },
      },
      scrollToTop(animated = true) {
        cancelDrag()
        const y = systemHeader ? Math.min(-headerHeight, expandedTop.current) : 0
        scrollRef.current?.scrollTo({ y, animated })
      },
    }
  }
}
