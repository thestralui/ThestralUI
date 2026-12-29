'use client'

import { requestFrame, cancelFrame } from '../../../runtime/ports/frames'
import { composeRefs, createRefComponent } from '../../../runtime/refs/compose-refs'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { isWeb as runtimeIsWeb } from '../../../runtime/environment'
import { View } from '../../../styling/types/native-view'
import { type GetProps } from '../../../styling/types/types'
import type { ScrollViewRef } from '../../layout/scroll-view'
import { ScrollView } from '../../layout/scroll-view'
import { useControllableState } from '../../../hooks/use-controllable-state'
import React, { useEffect, useRef, useState } from 'react'
import { SheetPanGestureRefContext } from './gesture-sheet-context'
import { getGestureHandlerState, isGestureHandlerEnabled } from './gesture-state'
import { useSheetContext } from './sheet-context'
import type { SheetScopedProps } from './sheet.types'
import { useSheetScrollViewGestures } from './use-sheet-scroll-view-gestures'
import {
  getStableLayoutViewportHeight,
  getWebKeyboardBottomInset,
  measureFocusedInput,
  observeFocusedInput,
  sheetScrollEvent,
} from '../../../styling/ports/sheet-viewport'

const isWeb =
  process.env.THESTRALUI_TARGET === 'web' ||
  (process.env.THESTRALUI_TARGET !== 'native' && runtimeIsWeb)

const SHEET_SCROLL_VIEW_NAME = 'SheetScrollView'
// plain object, not a style piece: these values are static (no theme tokens),
// and style() warns when a lazily-required module first evaluates during a
// render — which is exactly when a route-level sheet module loads.
const sheetContentStyle = { minHeight: '100%' }

type SheetScrollViewBaseProps = GetProps<typeof ScrollView>

type SheetScrollViewProps = SheetScopedProps<
  SheetScrollViewBaseProps & {
    h?: SheetScrollViewBaseProps['height']
    o?: SheetScrollViewBaseProps['opacity']
    pos?: SheetScrollViewBaseProps['position']
  }
>

const SheetScrollViewCustom = createRefComponent<ScrollViewRef, SheetScrollViewProps>(
  (
    {
      scope,
      children,
      onScroll,
      onLayout,
      scrollEnabled: scrollEnabledProp,
      style,
      ...props
    }: SheetScrollViewProps,
    ref
  ) => {
    const context = useSheetContext(scope)
    if (context.onlyShowContainer)
      throw new Error('Custom Sheet scrolling requires a custom Sheet')
    const panGestureRef = React.useContext(SheetPanGestureRefContext)
    const { scrollBridge, setHasScrollView, hasFit, screenSize } = context
    const keyboardOccludedHeight = Math.max(0, context.keyboardOccludedHeight || 0)
    const isKeyboardVisible = context.isKeyboardVisible
    const [scrollEnabled] = useControllableState({
      prop: scrollEnabledProp,
      defaultProp: true,
    })
    const scrollRef = React.useRef<ScrollViewRef | null>(null)

    const [hasScrollableContent, setHasScrollableContent] = useState(true)
    const parentHeight = useRef(0)
    const contentHeight = useRef<number | undefined>(undefined)
    // the sheet's authoritative pre-keyboard frame height (see SheetImpl). a
    // scroll-view-local high-water mark used to live here, but it was unreliable
    // (the ref could read 0 if the view remounted on focus / never laid out while
    // closed), so the height now comes from the sheet, which doesn't remount.
    const frozenFrameHeight = Math.max(0, context.keyboardStableFrameHeight || 0)

    // with snapPointsMode="fit", Container is content-sized (flex: 0, flex-basis: auto, height: undefined).
    // a flex: 1 child can't grow inside a content-sized parent, so the ScrollView (and the Container
    // around it) collapse to 0 height. instead, let the ScrollView size to its content and cap it
    // at the available viewport (screenSize / maxContentSize) so scrolling kicks in for tall content.
    const fitSizingProps = hasFit
      ? {
          flex: undefined as undefined,
          height: undefined as undefined,
          maxHeight: screenSize || undefined,
          flexShrink: 1,
          minHeight: 0,
        }
      : { flex: 1 }
    const contentContainerStyle = hasFit ? undefined : sheetContentStyle

    // when the keyboard is open, pin the scroll view to the sheet's pre-keyboard
    // frame height (frozenFrameHeight), overriding any consumer maxHeight. on web
    // that maxHeight is often tied to useWindowDimensions, which SHRINKS when the
    // keyboard opens and would otherwise collapse the sheet. holding the height
    // constant means the web frame can translate without resizing. applied
    // last in the ordered style array so it wins.
    const keyboardFrozenOverride =
      isWeb && hasFit && isKeyboardVisible && frozenFrameHeight > 0
        ? { height: frozenFrameHeight, maxHeight: frozenFrameHeight }
        : null
    const scrollViewStyle = [
      ...(Array.isArray(style) ? style : [style]),
      keyboardFrozenOverride,
    ]

    const { enabled, ScrollView: RNGHScrollView } = getGestureHandlerState()
    const nativeScroll = enabled && RNGHScrollView && panGestureRef
    const Component = nativeScroll ? (RNGHScrollView as typeof ScrollView) : ScrollView

    // RNGH scroll locking state
    const currentScrollOffset = useRef(0)
    const lastEmittedScrollOffset = useRef(0)
    const focusedInputScrollFrame = useRef(0)

    const forceScrollTo = React.useCallback((y: number) => {
      scrollRef.current?.scrollTo?.({ x: 0, y, animated: false })
      currentScrollOffset.current = y
    }, [])

    const setScrollEnabled = React.useCallback(
      (next: boolean, lockTo?: number) => {
        const lockY = next
          ? undefined
          : (lockTo ?? scrollBridge.scrollLockY ?? currentScrollOffset.current)
        if (scrollBridge.enabled === next && scrollBridge.scrollLockY === lockY) return
        scrollBridge.enabled = next
        scrollBridge.scrollLockY = lockY
        if (lockY !== undefined && currentScrollOffset.current !== lockY)
          forceScrollTo(lockY)
      },
      [forceScrollTo, scrollBridge]
    )

    const emitManualScroll = React.useCallback(
      (node: React.ComponentRef<'span'>, y: number) => {
        currentScrollOffset.current = y
        scrollBridge.y = y
        if (y > 0) scrollBridge.scrollStartY = -1
        lastEmittedScrollOffset.current = y
        onScroll?.(sheetScrollEvent(node, y) as any)
      },
      [onScroll, scrollBridge]
    )

    const scrollFocusedInputClearOfKeyboard = React.useCallback(() => {
      if (!isWeb || !hasFit || !isKeyboardVisible || keyboardOccludedHeight <= 0) {
        return
      }
      const layout = measureFocusedInput(scrollRef.current?.getScrollableNode())
      if (!layout) return

      const keyboardHeight = Math.max(keyboardOccludedHeight, getWebKeyboardBottomInset())
      if (keyboardHeight <= 0) return

      const { activeRect, nodeRect } = layout
      const margin = 12
      const keyboardTop = getStableLayoutViewportHeight() - keyboardHeight
      const visibleTop = nodeRect.top + margin
      const visibleBottom = Math.min(nodeRect.bottom, keyboardTop) - margin
      let nextScrollTop = layout.top

      if (activeRect.bottom > visibleBottom) {
        nextScrollTop += Math.ceil(activeRect.bottom - visibleBottom)
      } else if (activeRect.top < visibleTop) {
        nextScrollTop -= Math.ceil(visibleTop - activeRect.top)
      }

      nextScrollTop = Math.max(0, Math.min(layout.max, nextScrollTop))
      if (nextScrollTop === layout.top) return

      layout.scroll(nextScrollTop)
      currentScrollOffset.current = nextScrollTop
      scrollBridge.y = nextScrollTop
      if (nextScrollTop > 0) scrollBridge.scrollStartY = -1
    }, [hasFit, isKeyboardVisible, keyboardOccludedHeight, scrollBridge])

    const scheduleFocusedInputScroll = React.useCallback(() => {
      if (!isWeb || !hasFit) return
      cancelFrame(focusedInputScrollFrame.current)
      focusedInputScrollFrame.current = requestFrame(() => {
        scrollFocusedInputClearOfKeyboard()
        focusedInputScrollFrame.current = requestFrame(scrollFocusedInputClearOfKeyboard)
      })
    }, [hasFit, scrollFocusedInputClearOfKeyboard])

    useEffect(() => {
      if (!isWeb || !hasFit) return
      scheduleFocusedInputScroll()
      const release = observeFocusedInput(scheduleFocusedInputScroll)
      return () => {
        cancelFrame(focusedInputScrollFrame.current)
        release()
      }
    }, [hasFit, scheduleFocusedInputScroll])

    useEffect(() => {
      setHasScrollView(true)
      if (isGestureHandlerEnabled()) {
        scrollBridge.setScrollEnabled = setScrollEnabled
        scrollBridge.forceScrollTo = forceScrollTo
      }
      return () => {
        setHasScrollView(false)
        scrollBridge.setScrollEnabled = undefined
        scrollBridge.forceScrollTo = undefined
      }
    }, [setHasScrollView, scrollBridge, forceScrollTo, setScrollEnabled])

    const updateScrollable = () => {
      if (parentHeight.current && contentHeight.current !== undefined) {
        setHasScrollableContent(contentHeight.current > parentHeight.current)
      }
    }

    useEffect(() => {
      scrollBridge.hasScrollableContent = hasScrollableContent
    }, [hasScrollableContent, scrollBridge])

    // platform-specific gesture handling
    const gestureProps = useSheetScrollViewGestures({
      scrollRef,
      scrollBridge,
      hasScrollableContent,
      scrollEnabled,
      setScrollEnabled,
      onManualScroll: emitManualScroll,
    })

    // content wrapper for measuring height
    const contentWrapper = (
      <View
        onLayout={(e) => {
          const height = Math.floor(e.nativeEvent.layout.height)
          if (height !== contentHeight.current) {
            contentHeight.current = height
            updateScrollable()
            if (keyboardOccludedHeight > 0) {
              scheduleFocusedInputScroll()
            }
          }
        }}
      >
        {children}
        {keyboardOccludedHeight > 0 && (
          <View
            data-sheet-keyboard-scroll-pad
            height={keyboardOccludedHeight}
            width="100%"
          />
        )}
      </View>
    )

    return (
      <Component
        {...(nativeScroll
          ? {
              simultaneousHandlers: [panGestureRef],
              bounces: false,
              keyboardShouldPersistTaps: 'always' as const,
              keyboardDismissMode: 'none' as const,
            }
          : { ...fitSizingProps, className: '_ovs-contain', ...gestureProps })}
        ref={composeRefs(scrollRef as any, ref)}
        scrollEventThrottle={1}
        scrollEnabled={scrollEnabled}
        contentContainerStyle={contentContainerStyle}
        onLayout={(event) => {
          parentHeight.current = Math.ceil(event.nativeEvent.layout.height)
          updateScrollable()
          onLayout?.(event)
        }}
        onScroll={(event) => {
          const { y } = event.nativeEvent.contentOffset
          currentScrollOffset.current = y

          const locked = scrollBridge.scrollLockY
          if (nativeScroll && locked !== undefined) {
            if (y !== locked) forceScrollTo(locked)
            scrollBridge.y = locked
            if (lastEmittedScrollOffset.current !== locked) {
              lastEmittedScrollOffset.current = locked
              onScroll?.({
                ...event,
                nativeEvent: {
                  ...event.nativeEvent,
                  contentOffset: { ...event.nativeEvent.contentOffset, y: locked },
                },
              })
            }
            return
          }

          scrollBridge.y = y
          if (y > 0) scrollBridge.scrollStartY = -1
          lastEmittedScrollOffset.current = y
          onScroll?.(event)
        }}
        {...props}
        style={nativeScroll ? [fitSizingProps, ...scrollViewStyle] : scrollViewStyle}
      >
        {contentWrapper}
      </Component>
    )
  }
)

export const SheetScrollView = createStyledHOC(
  ScrollView,
  (propsIn: SheetScopedProps<{}>, ref) => {
    const { scope, ...props }: SheetScrollViewProps = propsIn
    const context = useSheetContext(scope)
    if (isWeb || !context.onlyShowContainer) {
      return <SheetScrollViewCustom {...props} scope={scope} ref={ref} />
    }
    return <ScrollView {...props} ref={ref} />
  },
  {
    disableTheme: true,
    displayName: SHEET_SCROLL_VIEW_NAME,
  }
)
