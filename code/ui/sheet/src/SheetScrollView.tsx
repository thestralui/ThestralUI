import {
  composeRefs,
  createRefComponent,
  createStyledHOC,
  isWeb,
  View,
  type GetProps,
} from '@thestralui/core'
import { isAndroid } from '@thestralui/constants'
import type { ScrollViewRef } from '@thestralui/scroll-view'
import { ScrollView } from '@thestralui/scroll-view'
import { useControllableState } from '@thestralui/use-controllable-state'
import React, { useEffect, useRef, useState } from 'react'
import { SheetPanGestureRefContext } from './GestureSheetContext'
import { getGestureHandlerState, isGestureHandlerEnabled } from './gestureState'
import { MaterialSheetViewportContext, useSheetContext } from './SheetContext'
import type { SheetScopedProps } from './types'
import { useSheetScrollViewGestures } from './useSheetScrollViewGestures'
import {
  getStableLayoutViewportHeight,
  getWebKeyboardBottomInset,
  isEditableElement,
} from './webViewport'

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
      hasFit && isKeyboardVisible && frozenFrameHeight > 0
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
      (node: HTMLElement, y: number) => {
        currentScrollOffset.current = y
        scrollBridge.y = y
        if (y > 0) scrollBridge.scrollStartY = -1
        lastEmittedScrollOffset.current = y
        onScroll?.({
          nativeEvent: {
            contentOffset: {
              x: node.scrollLeft,
              y,
            },
            contentSize: {
              height: node.scrollHeight,
              width: node.scrollWidth,
            },
            layoutMeasurement: {
              height: node.offsetHeight,
              width: node.offsetWidth,
            },
          },
          timeStamp: Date.now(),
        } as any)
      },
      [onScroll, scrollBridge]
    )

    const scrollFocusedInputClearOfKeyboard = React.useCallback(() => {
      if (!isWeb || !hasFit || !isKeyboardVisible || keyboardOccludedHeight <= 0) {
        return
      }
      const node = scrollRef.current?.getScrollableNode() as HTMLElement | undefined
      const active = document.activeElement as HTMLElement | null
      if (!node || !active || !isEditableElement(active) || !node.contains(active)) {
        return
      }

      const keyboardHeight = Math.max(keyboardOccludedHeight, getWebKeyboardBottomInset())
      if (keyboardHeight <= 0) return

      const activeRect = active.getBoundingClientRect()
      const nodeRect = node.getBoundingClientRect()
      const margin = 12
      const keyboardTop = getStableLayoutViewportHeight() - keyboardHeight
      const visibleTop = nodeRect.top + margin
      const visibleBottom = Math.min(nodeRect.bottom, keyboardTop) - margin
      let nextScrollTop = node.scrollTop

      if (activeRect.bottom > visibleBottom) {
        nextScrollTop += Math.ceil(activeRect.bottom - visibleBottom)
      } else if (activeRect.top < visibleTop) {
        nextScrollTop -= Math.ceil(visibleTop - activeRect.top)
      }

      const maxScrollTop = Math.max(0, node.scrollHeight - node.clientHeight)
      nextScrollTop = Math.max(0, Math.min(maxScrollTop, nextScrollTop))
      if (nextScrollTop === node.scrollTop) return

      node.scrollTop = nextScrollTop
      currentScrollOffset.current = nextScrollTop
      scrollBridge.y = nextScrollTop
      if (nextScrollTop > 0) scrollBridge.scrollStartY = -1
    }, [hasFit, isKeyboardVisible, keyboardOccludedHeight, scrollBridge])

    const scheduleFocusedInputScroll = React.useCallback(() => {
      if (!isWeb || !hasFit) return
      cancelAnimationFrame(focusedInputScrollFrame.current)
      focusedInputScrollFrame.current = requestAnimationFrame(() => {
        scrollFocusedInputClearOfKeyboard()
        focusedInputScrollFrame.current = requestAnimationFrame(
          scrollFocusedInputClearOfKeyboard
        )
      })
    }, [hasFit, scrollFocusedInputClearOfKeyboard])

    useEffect(() => {
      if (!isWeb || !hasFit) return
      scheduleFocusedInputScroll()
      window.addEventListener('focusin', scheduleFocusedInputScroll)
      window.visualViewport?.addEventListener('resize', scheduleFocusedInputScroll)

      return () => {
        cancelAnimationFrame(focusedInputScrollFrame.current)
        window.removeEventListener('focusin', scheduleFocusedInputScroll)
        window.visualViewport?.removeEventListener('resize', scheduleFocusedInputScroll)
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
    }, [hasScrollableContent])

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

// Increasing the peek cannot enlarge a scroller with its own height cap.
// Native style arrays can carry that constraint independently of style props.
function hasHeightConstraint(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(hasHeightConstraint)
  if (!value || typeof value !== 'object') return false
  return (
    ('height' in value && value.height != null) ||
    ('h' in value && value.h != null) ||
    ('maxHeight' in value && value.maxHeight != null) ||
    ('maxH' in value && value.maxH != null) ||
    ('mah' in value && value.mah != null)
  )
}

export const SheetScrollView = createStyledHOC(
  ScrollView,
  (propsIn: SheetScopedProps<{}>, ref) => {
    const { scope, ...props }: SheetScrollViewProps = propsIn
    const context = useSheetContext(scope)
    const measureViewport = React.useContext(MaterialSheetViewportContext)
    if (isWeb || !context.onlyShowContainer) {
      return <SheetScrollViewCustom {...props} scope={scope} ref={ref} />
    }
    if (!isAndroid) return <ScrollView {...props} ref={ref} />
    if (
      measureViewport &&
      !props.horizontal &&
      !hasHeightConstraint(props) &&
      !hasHeightConstraint(props.style)
    ) {
      const onLayout = props.onLayout
      props.onLayout = (event) => {
        const { width, height } = event.nativeEvent.layout
        if (width > 0) measureViewport(height)
        onLayout?.(event)
      }
    }
    // An inner scroller cannot measure the space available to the sheet.
    return (
      <MaterialSheetViewportContext.Provider value={null}>
        <ScrollView {...props} ref={ref} />
      </MaterialSheetViewportContext.Provider>
    )
  },
  {
    disableTheme: true,
    displayName: SHEET_SCROLL_VIEW_NAME,
  }
)
