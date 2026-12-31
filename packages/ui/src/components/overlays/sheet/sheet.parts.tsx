'use client'

import { observeSheetRows } from '../../../runtime/ports/sheet-rows'
import { useSafeAreaInsets } from './use-safe-area-insets'
import {
  AdaptCapabilities,
  useAdaptContext,
  useAdaptTargetScope,
} from '../../../behaviors/layering/adapt/Adapt'
import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import { useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useComposedRefs } from '../../../runtime/refs'
import { createChangeEventDetails } from '../../../styling/eventDetails'
import { composeEventHandlers } from '../../../styling/composeEventHandlers'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { useDidFinishSSR } from '../../../runtime/hydration'
import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { styled } from '../../../styling/styled'
import { getPressLabelProps } from '../../../behaviors/accessibility/getPressLabelProps'
import { useComponentMessages } from '../../../behaviors/messages/MessageProvider'
import { sheetMessages } from '../../../behaviors/messages/en'
import { View, type ViewProps } from '../../../styling/types/native-view'
import { type GetProps, type ThestralUIElement } from '../../../styling/types/types'
import { resolveViewZIndex } from '../../../behaviors/layering/portal/helpers'
import { RemoveScroll } from '../../../behaviors/layering/RemoveScroll'
import { XStack, YStack } from '../../layout/stack'
import { StackZIndexContext } from '../../../behaviors/layering/z-index/StackZIndex'
import type { FunctionComponent, Ref } from 'react'
import { useContext, useEffect, useRef } from 'react'
import type { ViewInstance as RNView } from '../../../styling/types/native'
import {
  SHEET_BACKGROUND_NAME,
  SHEET_CONTAINER_NAME,
  SHEET_HANDLE_NAME,
  SHEET_OVERLAY_MARKER,
  SHEET_OVERLAY_NAME,
} from './sheet.constants'
import { useAdaptedOverlay } from './use-adapted-overlay'
import { getNativeSheet } from './native-sheet'
import {
  SheetOverlayLayerContext,
  useNativeGrabber,
  useAnimatedPosition,
  useSheetContext,
} from './sheet-context'
import { SheetImplementationCustom } from './sheet-implementation-custom'
import { SheetScrollView } from './sheet-scroll-view'
import type { SheetProps, SheetScopedProps } from './sheet.types'
import { useSheetController } from './use-sheet-controller'
import { useSheetOffscreenSize } from './use-sheet-offscreen-size'
import { getMaxViewportHeight } from '../../../styling/ports/sheet-viewport'

const isWeb = process.env.THESTRALUI_TARGET !== 'native'

export type * from './sheet.types'

type SheetStyleShorthandProps = {
  h?: ViewProps['height']
  o?: ViewProps['opacity']
  pos?: ViewProps['position']
}

type SheetViewProps<ExtraProps extends object = {}> = SheetScopedProps<
  GetProps<typeof View> & SheetStyleShorthandProps & ExtraProps
>

const openPointerEvents = {
  open: {
    true: { pointerEvents: 'auto' },
    false: { pointerEvents: 'none' },
  },
} as const

const SheetHandleFrame = styled(XStack, {
  displayName: SHEET_HANDLE_NAME,

  // the behavior Handle ships no opacity rules; open/close aesthetics (fade in
  // when open, dim when idle) live in the copied skin. see the canonical skin.
  variants: openPointerEvents,
})

const SheetOverlayFrame = styled(
  YStack,
  {
    displayName: SHEET_OVERLAY_NAME,
    inset: 0,
    position: 'absolute',
    zIndex: 100_000 - 1,
    pointerEvents: 'auto',

    variants: openPointerEvents,
  },
  { [SHEET_OVERLAY_MARKER]: true } as {}
)

const SheetContainerFrame = styled(YStack, {
  displayName: SHEET_CONTAINER_NAME,
  flex: 1,
  position: 'relative',
  zIndex: 0,
  width: '100%',
})

const SheetBackgroundFrame = styled(YStack, {
  displayName: SHEET_BACKGROUND_NAME,
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  zIndex: -1,
  pointerEvents: 'none',
})

export const SheetHandle = createStyledHOC(
  SheetHandleFrame,
  (propsIn: SheetScopedProps<{}>, forwardedRef) => {
    const { scope, ...props }: SheetViewProps = propsIn
    if (process.env.THESTRALUI_TARGET === 'native') {
      // Native style wrappers can forward empty press callbacks with their hover styles.
      if (props.onPressIn === undefined) delete props.onPressIn
      if (props.onPress === undefined) delete props.onPress
    }
    const context = useSheetContext(scope)
    const messages = useComponentMessages(sheetMessages)
    const useGrabber = isWeb ? undefined : useNativeGrabber
    useGrabber?.(context.onlyShowContainer)
    const composedRef = useComposedRefs<ThestralUIElement>(
      context.handleRef,
      forwardedRef
    )
    const wasDraggingRef = useRef(false)

    useEffect(() => {
      if (!context.scrollBridge) return
      return context.scrollBridge.onParentDragging((isDragging: boolean) => {
        if (isDragging) {
          wasDraggingRef.current = true
        }
      })
    }, [context.scrollBridge])

    if (!isWeb && context.onlyShowContainer) {
      return null
    }

    const positions = context.snapPoints.length - Number(context.dismissOnSnapToBottom)
    if (positions < 2 && !props.onPress) {
      return <SheetHandleFrame ref={composedRef} open={context.open} {...props} />
    }

    return (
      <SheetHandleFrame
        ref={composedRef}
        role={isWeb ? undefined : 'button'}
        {...(!props.accessibilityLabel &&
          !props.accessibilityLabelledBy &&
          !props['aria-labelledby'] &&
          getPressLabelProps(props.children, messages['sheet.handle']))}
        onPressIn={() => {
          wasDraggingRef.current = false
        }}
        onPress={() => {
          if (wasDraggingRef.current) {
            wasDraggingRef.current = false
            return
          }
          const nextPos = (context.position + 1) % positions
          context.setPosition(nextPos)
        }}
        open={context.open}
        {...props}
      />
    )
  }
)

export const SheetOverlay = createStyledHOC(
  SheetOverlayFrame,
  (propsIn: SheetScopedProps<{}>, ref) => {
    const { scope, ...props }: SheetViewProps = propsIn
    const context = useSheetContext(scope)
    const adapted = useAdaptedOverlay()
    const registerOverlay = useContext(SheetOverlayLayerContext)
    const messages = useComponentMessages(sheetMessages)
    const didWarn = useRef(false)

    useIsomorphicLayoutEffect(() => {
      if (isWeb || !context.onlyShowContainer) return registerOverlay?.()
    }, [context.onlyShowContainer, registerOverlay])

    if (!isWeb && context.onlyShowContainer) {
      return null
    }

    if (!registerOverlay) {
      if (process.env.NODE_ENV === 'development' && !didWarn.current) {
        didWarn.current = true
        console.error(
          'Sheet.Overlay must be a direct child of Sheet. Move it next to Sheet.Handle and Sheet.Container.'
        )
      }

      return null
    }

    return (
      <SheetOverlayFrame
        {...(!isWeb &&
          context.dismissOnOverlayPress && {
            'aria-label': props.accessibilityLabel ?? messages['sheet.close'],
          })}
        {...props}
        ref={ref}
        onPress={composeEventHandlers(
          props.onPress,
          context.dismissOnOverlayPress
            ? (event) => {
                const details = createChangeEventDetails(
                  'outside-press',
                  event,
                  event.target,
                  { interaction: 'pointer' as const }
                )
                adapted?.onPointerDownOutside?.(details)
                adapted?.onInteractOutside?.(details)
                if (!details.isCanceled) context.setOpen(false, details)
              }
            : undefined
        )}
      />
    )
  }
)

type ExtraContainerProps = {
  /**
   * Adds padding accounting for the currently offscreen content, so if you put a flex element inside
   * the sheet, it will always flex to the height of the visible amount of the sheet. If this is not
   * turned on, the inner content is always set to the max height of the sheet.
   */
  adjustPaddingForOffscreenContent?: boolean
}

export const SheetContainer = createStyledHOC(
  SheetContainerFrame,
  (propsIn: SheetScopedProps<ExtraContainerProps>, forwardedRef) => {
    const {
      scope,
      adjustPaddingForOffscreenContent,
      children,
      ...props
    }: SheetViewProps<ExtraContainerProps> = propsIn
    const context = useSheetContext(scope)
    const { hasFit, frameSize, contentRef, open } = context
    const containerRef = useRef<ThestralUIElement>(null)
    const composedContentRef = useComposedRefs(forwardedRef, contentRef, containerRef)
    const offscreenSize = useSheetOffscreenSize(context)
    const stableFrameSize = useRef(frameSize)

    useEffect(() => {
      if (open && frameSize) {
        stableFrameSize.current = frameSize
      }
    }, [open, frameSize])

    const insets = useSafeAreaInsets()
    const onlyContainer = !isWeb && context.onlyShowContainer
    const bottomInset = !isWeb && !onlyContainer && context.modal ? insets?.bottom : 0
    const height = onlyContainer
      ? undefined
      : hasFit
        ? open
          ? undefined
          : stableFrameSize.current || undefined
        : frameSize
    const adjust = !onlyContainer && adjustPaddingForOffscreenContent
    // The animated surface stays at its maximum height. Bound the body at the
    // selected stop so a scroll view can reveal the last focused control.
    const visibleHeight =
      open && !adjust && offscreenSize > 0 && frameSize > 0
        ? Math.max(0, frameSize - offscreenSize)
        : undefined
    useIsomorphicLayoutEffect(() => {
      if (isWeb && visibleHeight !== undefined && containerRef.current)
        return observeSheetRows(
          containerRef.current as NonNullable<React.ComponentRef<'span'>['parentElement']>
        )
    }, [visibleHeight])
    const sheetContents = (
      <StackZIndexContext zIndex={resolveViewZIndex(props.zIndex)}>
        <SheetContainerFrame
          ref={composedContentRef}
          flex={hasFit && (open || onlyContainer) ? 0 : 1}
          flexBasis={hasFit ? 'auto' : undefined}
          flexShrink={hasFit && !onlyContainer ? 1 : undefined}
          maxHeight={onlyContainer && hasFit ? undefined : (visibleHeight ?? '100%')}
          {...(visibleHeight !== undefined &&
            (isWeb
              ? { overflowY: 'auto' as const }
              : { overflow: 'hidden' as const, removeClippedSubviews: true }))}
          height={height}
          pointerEvents={open ? 'auto' : 'none'}
          {...(!!bottomInset && { paddingBottom: bottomInset })}
          {...(props.asChild &&
            adjust && { paddingBottom: offscreenSize + (bottomInset ?? 0) })}
          data-state={open ? 'open' : 'closed'}
          {...props}
          {...(onlyContainer && {
            onLayout: composeEventHandlers(props.onLayout, (event) => {
              context.setFrameSize(event.nativeEvent.layout.height)
            }),
          })}
        >
          {props.asChild || !adjust ? (
            children
          ) : (
            <>
              {children}
              <View data-sheet-offscreen-pad height={offscreenSize} width="100%" />
            </>
          )}
        </SheetContainerFrame>
      </StackZIndexContext>
    )

    if (context.onlyShowContainer) return sheetContents

    return (
      <RemoveScroll enabled={!context.disableRemoveScroll && context.open}>
        {sheetContents}
      </RemoveScroll>
    )
  }
)

type ExtraBackgroundProps = {
  /**
   * Disables the default background extension below the sheet. Leave this off
   * when a spring can overshoot on open so page content never shows through.
   */
  disableHideBottomOverflow?: boolean
}

export const SheetBackground = createStyledHOC(
  SheetBackgroundFrame,
  (propsIn: SheetScopedProps<ExtraBackgroundProps>, forwardedRef) => {
    const {
      scope,
      disableHideBottomOverflow,
      ...props
    }: SheetViewProps<ExtraBackgroundProps> = propsIn
    const context = useSheetContext(scope)
    if (!isWeb && context.onlyShowContainer) return null
    const bottomOverflow = isWeb
      ? Math.max(context.frameSize, getMaxViewportHeight())
      : context.frameSize

    return (
      <SheetBackgroundFrame
        ref={forwardedRef}
        data-sheet-background=""
        bottom={disableHideBottomOverflow || !context.modal ? 0 : -bottomOverflow}
        {...props}
      />
    )
  }
)

export const SheetRoot = createRefComponent<RNView, SheetProps>(
  function SheetRoot(props, ref) {
    const hydrated = useDidFinishSSR()
    const adaptTargetScope = useAdaptTargetScope()
    const adaptContext = useAdaptContext(adaptTargetScope ?? undefined)
    const isAdaptTarget = adaptTargetScope === adaptContext.scopeName
    const { isShowingNonSheet } = useSheetController(props.scope)
    // An enclosing dialog or popover may contain an independently opened sheet.
    const isShowingAdaptNonSheet =
      isAdaptTarget && !adaptContext.active && adaptContext.open

    const platform = !isWeb && shouldRenderNativePlatform(props.native)
    const SheetImplementation =
      platform && platform !== 'web'
        ? getNativeSheet(platform, props)
        : SheetImplementationCustom
    if (!SheetImplementation) return null

    if (isShowingAdaptNonSheet || isShowingNonSheet || !hydrated) {
      return null
    }

    const implementation = <SheetImplementation ref={ref} {...props} />

    return isAdaptTarget && adaptContext.active ? (
      <AdaptCapabilities scroll overlay dismiss>
        {implementation}
      </AdaptCapabilities>
    ) : (
      implementation
    )
  }
)

export const Sheet = /* @__PURE__ */ withStaticProperties(SheetRoot, {
  Root: SheetRoot,
  // the same callable as Sheet: decorating SheetRoot twice would make Sheet a bound copy
  Controlled: SheetRoot as unknown as FunctionComponent<
    Omit<SheetProps, 'open' | 'onOpenChange'> & { ref?: Ref<RNView> }
  > & {
    Container: typeof SheetContainer
    Background: typeof SheetBackground
    Overlay: typeof SheetOverlay
    Handle: typeof SheetHandle
    ScrollView: typeof SheetScrollView
  },
  useAnimatedPosition,
  Container: SheetContainer,
  Background: SheetBackground,
  Overlay: SheetOverlay,
  Handle: SheetHandle,
  ScrollView: SheetScrollView,
})

// Named parts can be used without the compound and its ScrollView.
function controlledSheet() {
  return Sheet.Controlled
}
export const SheetControlled = /* @__PURE__ */ controlledSheet()
