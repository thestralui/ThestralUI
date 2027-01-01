import { ThestralUIProvider as renderer } from '../../../runtime/ports/component-host'
import { returnPopoverFocus, virtualAnchor } from '../../../runtime/ports/placement'
import { guardDrawnControl } from '../../../runtime/control-mode'

import type {
  OpenChangeReason,
  UseHoverProps,
} from '../../../runtime/overlay/positioning'
import {
  Adapt,
  AdaptParent,
  AdaptPortalContents,
  ProvideAdaptContext,
  useAdaptContext,
  useAdaptIsActive,
} from '../../../behaviors/layering/adapt/Adapt'
import { Animate } from '../../../behaviors/presence/Animate'
import { ResetPresence } from '../../../behaviors/presence/PresenceContext'
import { useComposedRefs } from '../../../runtime/refs'
import {
  isAndroid,
  isWeb as runtimeIsWeb,
  useIsomorphicLayoutEffect,
} from '../../../runtime/environment'
import type { FrameFocusCaptureProps } from '../../../styling/types/native-view'
import type { GetRef } from '../../../styling/types/GetRef'
import type { NativeValue } from '@thestralui/core/controls/platform'
import type { ThestralUIElement } from '../../../styling/types/types'
import type { ViewProps } from '../../../styling/types/native-view'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { createStyledContext } from '../../../styling/createStyledContext'
import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import { useCreateShallowSetState } from '../../../styling/state/is-equal-shallow'
import { useEvent } from '../../../runtime/event'
import { useComponentMessages } from '../../../behaviors/messages/MessageProvider'
import { popoverMessages } from '../../../behaviors/messages/en'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { getPressLabelProps } from '../../../behaviors/accessibility/getPressLabelProps'
import { View } from '../../../styling/types/native-view'
import { Dismissable, DismissableBranch } from '../../../behaviors/layering/Dismissable'
import { type DismissableProps } from '../../../behaviors/layering/DismissableProps'
import { FloatingOverrideContext } from '../../../runtime/overlay/positioning'
import type { FocusScopeProps } from '../../../behaviors/focus/scope/types'
import { FocusScope } from '../../../behaviors/focus/scope/FocusScope'
import { FocusScopeController } from '../../../behaviors/focus/scope/FocusScopeController'
import { composeEventHandlers } from '../../../styling/composeEventHandlers'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import {
  Popper,
  PopperAnchor,
  PopperArrow,
  type PopperArrowExtraProps,
  PopperArrowFrame,
  type PopperArrowProps,
  PopperContent,
  PopperContentFrame,
  type PopperContentProps,
  type PopperProps,
  PopperProvider,
  usePopperContext,
  usePopperContextSlow,
} from '../../../behaviors/positioning/Popper'
import { needsPortalRepropagation } from '../../../behaviors/layering/portal/constants'
import { Portal } from '../../../behaviors/layering/Portal'
import { RemoveScroll } from '../../../behaviors/layering/RemoveScroll'
import { ScrollView, type ScrollViewProps } from '../../layout/scroll-view'
import {
  hasSystemPresentation,
  SystemPresentation,
} from '../presentation/system-presentation'
import type { YStackProps } from '../../layout/stack'
import { YStack } from '../../layout/stack'
import { useControllableState } from '../../../hooks/use-controllable-state'
import * as React from 'react'
import { popoverContentInset, ResponsivePopover } from './responsive-popover'
import { useFloatingContext } from './use-floating-context'
import { usePopoverFocus } from './use-popover-focus'

const isWeb =
  process.env.THESTRALUI_TARGET === 'web' ||
  (process.env.THESTRALUI_TARGET !== 'native' && runtimeIsWeb)

type ScopedPopoverProps<P> = Omit<P, 'scope'> & {
  scope?: PopoverScopes
}

const NativePopoverPlacement = React.createContext<
  Pick<PopoverProps, 'placement' | 'offset'> & { hovered?: boolean }
>({})

function openPopovers() {
  const runtime = renderer.getOverlayRuntime()
  runtime.overlay ??= {}
  return (runtime.overlay.popovers ??= new Set())
}

export const hasOpenPopovers = () => openPopovers().size > 0

export const closeOpenPopovers = () => {
  const open = openPopovers()
  if (!open.size) return false
  open.forEach((setOpen) => setOpen(false))
  return true
}

export const closeLastOpenedPopover = () => {
  const last = Array.from(openPopovers()).pop()
  if (!last) return false
  last(false)
  return true
}

type PopoverVia = 'hover' | 'press'

export type PopoverProps = ScopedPopoverProps<PopperProps> & {
  /** Use the platform presentation, anchored on regular-width iOS and adaptive on iPhone. */
  native?: NativeValue
  /** Identifier of an external initiating control, such as a native toolbar item. */
  anchorID?: string
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean, via?: PopoverVia) => void

  /**
   * When true, children never un-mount, otherwise they mount on open.
   * When "lazy", they mount inside a startTransition after first render.
   *
   * @default false
   */
  keepChildrenMounted?: boolean | 'lazy'

  /**
   * Enable staying open while mouseover
   */
  hoverable?: boolean | UseHoverProps

  /**
   * disable opening when the trigger receives keyboard focus.
   * defaults to true unless hoverable is enabled.
   */
  disableFocus?: boolean

  /**
   * Disable the dismissable layer (escape key, outside click handling).
   * Useful for popovers that stay mounted but are visually hidden.
   */
  disableDismissable?: boolean

  /**
   * z-index for the popover portal. Use this when popovers need to appear
   * above other portaled content like dialogs or fixed headers.
   *
   * By default, ThestralUI automatically stacks overlays - later-opened content
   * appears above earlier content, and nested content appears above its parent.
   * Only set this if you need to override the automatic stacking behavior.
   *
   * @see https://github.com/roopism/thestralUI
   */
  zIndex?: number
}

// let users override for type safety
export type PopoverScopes = string

type PopoverContextValue = {
  native?: boolean
  anchorID?: string
  customAnchorRef?: React.RefObject<any>
  popoverScope: string
  adaptScope: string
  id: string
  triggerRef: React.RefObject<any>
  contentId?: string
  open: boolean
  onOpenChange(open: boolean, via: 'hover' | 'press'): void
  onOpenToggle(): void
  hasCustomAnchor: boolean
  onCustomAnchorAdd(): void
  onCustomAnchorRemove(): void
  breakpointActive?: boolean
  keepChildrenMounted?: boolean | 'lazy'
  disableDismissable?: boolean
  hoverable?: boolean | object
  anchorTo?: Rect
  // scoped branches Set for DismissableBranch/Dismissable to share
  branches: Set<React.ComponentRef<'span'>>
  // carry dismissal intent through focus restoration.
  closeReasonRef?: React.RefObject<OpenChangeReason | undefined>
}

type PopoverTriggerStateSetter = React.Dispatch<React.SetStateAction<boolean>>

type PopoverTriggerContextValue = {
  triggerRef: React.RefObject<any>
  hasCustomAnchor: boolean
  anchorTo?: Rect
  branches: Set<React.ComponentRef<'span'>>
  onOpenToggle(): void
  setActiveTrigger(id: string | null): void
  registerTrigger(id: string, setOpen: PopoverTriggerStateSetter): void
  unregisterTrigger(id: string): void
}

export const PopoverContext = createStyledContext<PopoverContextValue>(
  // since we always provide this we can avoid setting here
  {},
  'Popover__'
)

// zIndex flows from root Popover prop to PopoverContent portal
export const PopoverZIndexContext = React.createContext<number | undefined>(undefined)

export const PopoverTriggerContext = createStyledContext<PopoverTriggerContextValue>(
  {},
  'PopoverTrigger__'
)

export const usePopoverContext = PopoverContext.useStyledContext
export const usePopoverTriggerContext = PopoverTriggerContext.useStyledContext

/**
 * Read reactive popover open state from the popover context.
 */
export function usePopoverOpen(scope?: string): boolean {
  return usePopoverContext(scope).open
}

/**
 * Hook to set up trigger registration/isolation logic.
 * Used internally by Popover and can be used by Tooltip.
 */
export function usePopoverTriggerSetup(open: boolean) {
  const triggerStateSettersRef = React.useRef(
    new Map<string, PopoverTriggerStateSetter>()
  )
  const activeTriggerIdRef = React.useRef<string | null>(null)

  const setActiveTrigger = useEvent((id: string | null) => {
    const prevId = activeTriggerIdRef.current
    if (prevId === id) return
    if (prevId) {
      triggerStateSettersRef.current.get(prevId)?.(false)
    }
    activeTriggerIdRef.current = id
    if (id && open) {
      triggerStateSettersRef.current.get(id)?.(true)
    }
  })

  const registerTrigger = useEvent(
    (id: string, setOpenState: PopoverTriggerStateSetter) => {
      triggerStateSettersRef.current.set(id, setOpenState)
      if (open && !activeTriggerIdRef.current) activeTriggerIdRef.current = id
      setOpenState(activeTriggerIdRef.current === id && open)
    }
  )

  const unregisterTrigger = useEvent((id: string) => {
    triggerStateSettersRef.current.delete(id)
    if (activeTriggerIdRef.current === id) {
      activeTriggerIdRef.current = null
    }
  })

  React.useEffect(() => {
    if (!open) {
      setActiveTrigger(null)
      return
    }
    const activeId =
      activeTriggerIdRef.current ?? triggerStateSettersRef.current.keys().next().value
    if (activeId) {
      activeTriggerIdRef.current = activeId
      triggerStateSettersRef.current.get(activeId)?.(true)
    }
  }, [open, setActiveTrigger])

  return { setActiveTrigger, registerTrigger, unregisterTrigger }
}

export type PopoverContextProviderProps = {
  native?: boolean
  anchorID?: string
  scope: string
  children: React.ReactNode
  // PopoverContext values
  open: boolean
  onOpenChange(open: boolean, via?: 'hover' | 'press'): void
  onOpenToggle(): void
  triggerRef: React.RefObject<any>
  id?: string
  contentId?: string
  hasCustomAnchor?: boolean
  onCustomAnchorAdd?: () => void
  onCustomAnchorRemove?: () => void
  anchorTo?: Rect
  // extra props for Popover (optional for Tooltip)
  adaptScope?: string
  breakpointActive?: boolean
  keepChildrenMounted?: boolean | 'lazy'
  disableDismissable?: boolean
  hoverable?: boolean | object
  closeReasonRef?: React.RefObject<OpenChangeReason | undefined>
}

/**
 * Provider that sets up both PopoverContext and PopoverTriggerContext.
 * Use this in Tooltip or other components that need popover trigger behavior.
 */
export const PopoverContextProvider = React.memo(
  ({
    scope,
    children,
    open,
    onOpenChange,
    onOpenToggle,
    triggerRef,
    id = '',
    contentId,
    native,
    anchorID,
    hasCustomAnchor = false,
    onCustomAnchorAdd = voidFn,
    onCustomAnchorRemove = voidFn,
    anchorTo,
    adaptScope,
    breakpointActive,
    keepChildrenMounted,
    disableDismissable,
    hoverable,
    closeReasonRef,
  }: PopoverContextProviderProps) => {
    const customAnchorRef = React.useRef<ThestralUIElement>(null)
    const [branches] = React.useState(() => new Set<React.ComponentRef<'span'>>())
    const { setActiveTrigger, registerTrigger, unregisterTrigger } =
      usePopoverTriggerSetup(open)

    return (
      <PopoverContext.Provider
        scope={scope}
        native={native}
        anchorID={anchorID}
        customAnchorRef={customAnchorRef}
        popoverScope={scope}
        adaptScope={adaptScope}
        id={id}
        contentId={contentId}
        triggerRef={triggerRef}
        open={open}
        onOpenChange={onOpenChange}
        onOpenToggle={onOpenToggle}
        hasCustomAnchor={hasCustomAnchor}
        onCustomAnchorAdd={onCustomAnchorAdd}
        onCustomAnchorRemove={onCustomAnchorRemove}
        anchorTo={anchorTo}
        branches={branches}
        breakpointActive={breakpointActive}
        keepChildrenMounted={keepChildrenMounted}
        disableDismissable={disableDismissable}
        hoverable={hoverable}
        closeReasonRef={closeReasonRef}
      >
        <PopoverTriggerContext.Provider
          scope={scope}
          triggerRef={triggerRef}
          hasCustomAnchor={hasCustomAnchor}
          anchorTo={anchorTo}
          branches={branches}
          onOpenToggle={onOpenToggle}
          setActiveTrigger={setActiveTrigger}
          registerTrigger={registerTrigger}
          unregisterTrigger={unregisterTrigger}
        >
          {children}
        </PopoverTriggerContext.Provider>
      </PopoverContext.Provider>
    )
  }
)

const voidFn = () => {}

/* -------------------------------------------------------------------------------------------------
 * PopoverAnchor
 * -----------------------------------------------------------------------------------------------*/

export type PopoverAnchorProps = ScopedPopoverProps<YStackProps>

const PopoverAnchorComponent = createRefComponent<ThestralUIElement, PopoverAnchorProps>(
  function PopoverAnchor(props, forwardedRef) {
    const { scope, ...rest } = props
    const context = usePopoverContext(scope)
    const { onCustomAnchorAdd, onCustomAnchorRemove } = context || {}
    const anchorRef = useComposedRefs(forwardedRef, context.customAnchorRef)

    React.useEffect(() => {
      onCustomAnchorAdd()
      return () => onCustomAnchorRemove()
    }, [onCustomAnchorAdd, onCustomAnchorRemove])

    return <PopperAnchor scope={scope} {...rest} ref={anchorRef} />
  }
)

export const PopoverAnchor: typeof PopoverAnchorComponent =
  React.memo(PopoverAnchorComponent)

/* -------------------------------------------------------------------------------------------------
 * PopoverTrigger
 * -----------------------------------------------------------------------------------------------*/

export type PopoverTriggerProps = ScopedPopoverProps<
  ViewProps & {
    /**
     * When true, disables the built-in click-to-toggle behavior on the trigger.
     * Useful for hoverable popovers where you want to control open/close
     * entirely through hover or your own handlers.
     */
    disablePressTrigger?: boolean
  }
>

const PopoverTriggerComponent = createRefComponent<
  ThestralUIElement,
  PopoverTriggerProps
>(function PopoverTrigger(props, forwardedRef) {
  const { scope, disablePressTrigger, ...rest } = props
  const triggerContext = usePopoverTriggerContext(scope)
  const { hoverable, native, contentId, breakpointActive } = usePopoverContext(scope)
  const popperContext = usePopperContextSlow(scope)
  const triggerId = React.useId()
  const [open, setOpen] = React.useState(false)
  const anchorTo = triggerContext.anchorTo
  const triggerElRef = React.useRef<ThestralUIElement>(null)
  const composedTriggerRef = useComposedRefs(forwardedRef, triggerElRef)

  // A default-open presentation has no press event to identify its source.
  // The first mounted trigger supplies the initial anchor until one is activated.
  const { triggerRef } = triggerContext
  React.useLayoutEffect(() => {
    if (isWeb) return
    const trigger = triggerElRef.current
    triggerRef.current ??= trigger
    return () => {
      if (triggerRef.current === trigger) triggerRef.current = null
    }
  }, [triggerRef])

  const { registerTrigger, unregisterTrigger } = triggerContext
  React.useEffect(() => {
    registerTrigger(triggerId, setOpen)
    return () => {
      unregisterTrigger(triggerId)
    }
  }, [registerTrigger, unregisterTrigger, triggerId])

  const virtualRef = React.useMemo(() => {
    if (!anchorTo) {
      return null
    }
    const measure = (
      callback: (x: number, y: number, width: number, height: number) => void
    ) => callback(anchorTo.x, anchorTo.y, anchorTo.width, anchorTo.height)
    return {
      current: {
        getBoundingClientRect: () => (isWeb ? virtualAnchor(anchorTo) : anchorTo),
        ...(!isWeb && { measure, measureInWindow: measure }),
      },
    }
  }, [anchorTo])

  if (!rest.children) {
    return null
  }

  const activateSelf = () => {
    triggerContext.setActiveTrigger(triggerId)
    const el = triggerElRef.current
    if (el) {
      triggerContext.triggerRef.current = el
    }
  }

  const trigger = (
    <View
      aria-expanded={open}
      // aria-controls is supplied at runtime by floating-ui's useRole
      // (see useFloatingContext), pointing at the role="dialog" content
      // element while open - no manual wiring is needed or wanted here
      // (a manual id would point at the inner frame, not the dialog element)
      data-state={getState(open)}
      {...rest}
      ref={composedTriggerRef}
      onPress={composeEventHandlers(rest.onPress as any, () => {
        if (disablePressTrigger && (isWeb || !hoverable)) return
        activateSelf()
        triggerContext.onOpenToggle()
      })}
      onMouseEnter={composeEventHandlers(rest.onMouseEnter as any, activateSelf)}
      onPressIn={composeEventHandlers(rest.onPressIn as any, activateSelf)}
      onFocus={composeEventHandlers(rest.onFocus as any, (event) => {
        activateSelf()
        popperContext.getReferenceProps?.({ ref: triggerElRef })?.onFocus?.(event)
      })}
      onBlur={composeEventHandlers(rest.onBlur as any, (event) => {
        popperContext.getReferenceProps?.({ ref: triggerElRef })?.onBlur?.(event)
      })}
    />
  )

  // wrap trigger in DismissableBranch so clicking it doesn't fire pointerDownOutside
  // which would close the popover before onPress can toggle it
  const wrappedTrigger = isWeb ? (
    <DismissableBranch branches={triggerContext.branches}>{trigger}</DismissableBranch>
  ) : (
    trigger
  )

  return triggerContext.hasCustomAnchor ? (
    wrappedTrigger
  ) : (
    <PopperAnchor
      {...(virtualRef && { virtualRef })}
      scope={scope}
      asChild
      {...(isWeb &&
        (native || breakpointActive) && {
          'aria-controls': open && !breakpointActive ? contentId : undefined,
        })}
    >
      {wrappedTrigger}
    </PopperAnchor>
  )
})

export const PopoverTrigger: typeof PopoverTriggerComponent = React.memo(
  PopoverTriggerComponent
)

/* -------------------------------------------------------------------------------------------------
 * PopoverContent
 * -----------------------------------------------------------------------------------------------*/

export interface PopoverContentTypeProps extends Omit<
  PopoverContentImplProps,
  'disableOutsidePointerEvents'
> {
  /**
   * Enable smooth animation when the content position changes (e.g., when flipping sides)
   */
  animatePosition?: boolean | 'even-when-repositioning'
}

export type PopoverContentProps = PopoverContentTypeProps

const systemOwnedContentProps = [
  'onOpenAutoFocus',
  'onCloseAutoFocus',
  'trapFocus',
  'disableFocusScope',
  'onEscapeKeyDown',
  'onPointerDownOutside',
  'onFocusOutside',
  'onInteractOutside',
  'animatePosition',
  'enableRemoveScroll',
] as const

export const PopoverContent = createStyledHOC(
  PopperContentFrame,
  function PopoverContent(props: PopoverContentProps, forwardedRef) {
    const {
      trapFocus,
      enableRemoveScroll = false,
      zIndex: zIndexProp,
      scope,
      forceMount,
      ...contentImplProps
    } = props

    const appearance = useThemeScheme()
    const {
      placement: parentPlacement,
      offset,
      hovered,
    } = React.useContext(NativePopoverPlacement)
    const modal = isWeb && trapFocus === true && !hovered
    const placement =
      'placement' in props && typeof props.placement === 'string'
        ? props.placement
        : parentPlacement
    const context = usePopoverContext(scope)
    const adaptContext = useAdaptContext(context.adaptScope)
    const zIndexFromContext = React.useContext(PopoverZIndexContext)
    // prop on Content takes precedence for backwards compatibility, then context from root
    const zIndex = zIndexProp ?? zIndexFromContext
    const open = usePopoverOpen(scope)
    const contentRef = React.useRef<any>(null)
    const composedRefs = useComposedRefs(forwardedRef, contentRef)
    const isRightClickOutsideRef = React.useRef(false)
    const [isFullyHidden, setIsFullyHidden] = React.useState(!open)

    // Reset isFullyHidden when popover opens (useEffect avoids render-phase timing issues)
    // there was a hard to isolate bug in github.com/roopism/thestralUI where moving between /ui docs pages quickly
    // caused it to infinite loop, the setState in render (and useLayoutEffect) made it too prone
    // to bug, useEffect maybe fine here because its hidden, ok to be slightly delayed while hidden
    useIsomorphicLayoutEffect(() => {
      if (open && isFullyHidden) {
        setIsFullyHidden(false)
      }
    }, [open, isFullyHidden])

    const ignored =
      process.env.NODE_ENV !== 'production' &&
      !isWeb &&
      context.native &&
      !context.breakpointActive
        ? systemOwnedContentProps.filter((key) => props[key] != null).join(', ')
        : ''
    React.useEffect(() => {
      if (process.env.NODE_ENV !== 'production' && ignored)
        console.warn(
          `[ThestralUI] Popover.Content ignores ${ignored} in a native presentation. Use disableDismissable and onOpenChange for dismissal, or set native={false} for custom focus and positioning.`
        )
    }, [ignored])

    if (!isWeb && context.native && !context.breakpointActive) {
      Reflect.deleteProperty(contentImplProps, 'placement')
      // The system owns the presentation transition. Keep the inner frame
      // fully visible through entry, dismissal and interactive cancellation.
      for (const key of Object.keys(contentImplProps)) {
        if (/^(?:transition|lazyMount|enterStyle|exitStyle)$|^(?:enter|exit):/.test(key))
          Reflect.deleteProperty(contentImplProps, key)
      }
    }

    if (
      !isWeb &&
      context.native &&
      !context.breakpointActive &&
      hasSystemPresentation('Popover')
    ) {
      return (
        <SystemPresentation
          kind="popover"
          label={props['aria-label'] ?? props.accessibilityLabel}
          appearance={appearance}
          open={open}
          onOpenChange={(next) => context.onOpenChange(next, 'press')}
          onDismiss={() => setIsFullyHidden(true)}
          {...{ placement }}
          anchorID={context.anchorID}
          anchorRef={
            context.hasCustomAnchor ? context.customAnchorRef : context.triggerRef
          }
          anchorRect={context.anchorTo}
          dismissible={!context.disableDismissable}
        >
          {(open || !isFullyHidden || forceMount || context.keepChildrenMounted) && (
            <YStack {...popoverContentInset} {...contentImplProps} ref={composedRefs} />
          )}
        </SystemPresentation>
      )
    }

    if (context.native && !context.breakpointActive) {
      if (isWeb) {
        // The responsive dialog owns focus and dismissal. Its inner layout
        // frame must not receive these callbacks as unknown DOM listeners.
        for (const key of systemOwnedContentProps)
          Reflect.deleteProperty(contentImplProps, key)
        delete contentImplProps.alwaysDisable
      }
      return (
        <ResponsivePopover
          {...(isWeb && {
            contentId: context.contentId,
            interactions: props,
            offset: typeof offset === 'number' ? offset : undefined,
            width: typeof props.width === 'number' ? props.width : undefined,
            labelledBy: props['aria-labelledby'],
          })}
          open={open}
          onOpenChange={(next) => context.onOpenChange(next, 'press')}
          placement={placement}
          anchorID={context.anchorID}
          anchorRef={
            (context.hasCustomAnchor && context.customAnchorRef) || context.triggerRef
          }
          anchorRect={context.anchorTo}
          dismissible={!context.disableDismissable}
          enableRemoveScroll={
            props.enableRemoveScroll !== false && !props.alwaysDisable?.['remove-scroll']
          }
          label={props['aria-label']}
          keepMounted={Boolean(forceMount || context.keepChildrenMounted)}
        >
          <YStack {...popoverContentInset} {...contentImplProps} ref={composedRefs} />
        </ResponsivePopover>
      )
    }

    // Adapt only publishes the body. The selected target owns its renderer.
    if (
      !isWeb &&
      !context.breakpointActive &&
      !guardDrawnControl(
        'Popover',
        'same-style Popover',
        context.native ? 'native' : 'same-style'
      )
    )
      return null
    // when adapted to a Sheet, the content is portaled into the sheet via
    // Adapt.Contents. its mount lifecycle must follow the sheet's slide-out
    // (adaptContext.targetFullyHidden, driven by the Adapt handoff), NOT the
    // popup's own exit animation (isFullyHidden); the popup runs in passThrough
    // mode while adapted, so isFullyHidden either fires immediately (content
    // vanishes mid-slide) or never (content leaks), depending on driver.
    if (!forceMount && !context.keepChildrenMounted) {
      if (context.breakpointActive) {
        if (!open && adaptContext.targetFullyHidden) {
          return null
        }
      } else if (isFullyHidden && !open) {
        return null
      }
    }

    // Android clips an absolutely positioned panel inside a zero-height
    // wrapper. Fill the portal and let presses outside reach the dismiss layer.
    const fillPortal = isAndroid && !context.breakpointActive
    return (
      <PopoverPortal
        modal={modal}
        disableEscape={contentImplProps.alwaysDisable?.dismiss}
        passThrough={context.breakpointActive}
        context={context}
        open={open}
        visuallyActive={open || !isFullyHidden}
        zIndex={zIndex}
      >
        <View
          passThrough={context.breakpointActive}
          {...(fillPortal && { position: 'absolute', inset: 0 })}
          pointerEvents={
            !open
              ? 'none'
              : fillPortal
                ? 'box-none'
                : (contentImplProps.pointerEvents ?? 'auto')
          }
        >
          <PopoverContentImpl
            {...contentImplProps}
            context={context}
            open={open}
            forceMount={forceMount}
            enableRemoveScroll={enableRemoveScroll}
            ref={composedRefs}
            setIsFullyHidden={setIsFullyHidden}
            scope={scope}
            // we make sure we're not trapping once it's been closed
            // (closed !== unmounted when animating out)
            trapFocus={isWeb ? modal : (trapFocus ?? open)}
            {...(isWeb && hovered && { disableFocusScope: true })}
            {...(modal && { 'aria-modal': true })}
            disableOutsidePointerEvents={!isWeb || modal}
            onCloseAutoFocus={
              !isWeb || props.onCloseAutoFocus === false
                ? props.onCloseAutoFocus
                : composeEventHandlers(props.onCloseAutoFocus, (event) => {
                    if (event.isCanceled) return
                    const trigger = context.triggerRef.current
                    // A programmatically opened panel lets FocusScope restore
                    // the actual opener when it has no registered trigger.
                    if (!trigger && !isRightClickOutsideRef.current) return
                    event.cancel()
                    if (!isRightClickOutsideRef.current) returnPopoverFocus(trigger)
                  })
            }
            onPointerDownOutside={composeEventHandlers(
              props.onPointerDownOutside,
              (event) => {
                const originalEvent = event.event
                if (!originalEvent) return
                const ctrlLeftClick =
                  originalEvent.button === 0 && originalEvent.ctrlKey === true
                const isRightClick = originalEvent.button === 2 || ctrlLeftClick
                isRightClickOutsideRef.current = isRightClick
              },
              { checkDefaultPrevented: false }
            )}
            // When focus is trapped, a `focusout` event may still happen.
            // We make sure we don't trigger our `onDismiss` in such case.
            onFocusOutside={composeEventHandlers(
              props.onFocusOutside,
              (event) => {
                if (context.disableDismissable || (isWeb ? modal : (trapFocus ?? open)))
                  event.cancel()
              },
              { checkDefaultPrevented: false }
            )}
          />
        </View>
      </PopoverPortal>
    )
  },
  {
    staticConfig: {
      inlineProps: new Set([
        ...(PopperContentFrame.staticConfig.inlineProps || []),
        'zIndex',
        'opacity',
        'y',
      ]),
    },
  }
)

const useParentContexts = (scope: string) => {
  const context = usePopoverContext(scope)
  const triggerContext = usePopoverTriggerContext(scope)
  const popperContext = usePopperContext(scope)
  const adaptContext = useAdaptContext(context.adaptScope)
  return {
    popperContext,
    adaptContext,
    context,
    triggerContext,
  }
}

type ParentContexts = ReturnType<typeof useParentContexts>

// Capture the parent providers before moving children to a different host.
// Renderers with native context propagation need no extra subscriptions.
function usePortalParentContexts(scope: string) {
  const [useContexts] = React.useState(() =>
    needsPortalRepropagation() ? useParentContexts : () => null
  )
  return useContexts(scope)
}

function RepropagateParentContexts({
  adaptContext,
  children,
  context,
  triggerContext,
  popperContext,
}: ParentContexts & {
  children: React.ReactNode
}) {
  return (
    <PopperProvider scope={context.popoverScope} {...popperContext}>
      <PopoverContext.Provider scope={context.popoverScope} {...context}>
        <PopoverTriggerContext.Provider scope={context.popoverScope} {...triggerContext}>
          <ProvideAdaptContext {...adaptContext}>{children}</ProvideAdaptContext>
        </PopoverTriggerContext.Provider>
      </PopoverContext.Provider>
    </PopperProvider>
  )
}

const PortalAdaptSafe = ({
  children,
  context,
}: {
  children?: React.ReactNode
  context: PopoverContextValue
}) => {
  'use no memo'

  const parentContexts = usePortalParentContexts(context.popoverScope)
  if (parentContexts) {
    return (
      <AdaptPortalContents scope={context.adaptScope}>
        <RepropagateParentContexts {...parentContexts}>
          {children}
        </RepropagateParentContexts>
      </AdaptPortalContents>
    )
  }

  return <AdaptPortalContents scope={context.adaptScope}>{children}</AdaptPortalContents>
}

function PopoverPortal({
  modal,
  context,
  open,
  visuallyActive,
  zIndex,
  passThrough,
  children,
  onPress,
  disableEscape,
}: Pick<PopoverContentProps, 'zIndex' | 'passThrough' | 'children' | 'onPress'> & {
  disableEscape?: boolean
  modal: boolean
  context: PopoverContextValue
  open: boolean
  // true while open or still animating out - hides the portal host when false
  // (matters for keepChildrenMounted/forceMount content, see Portal.tsx)
  visuallyActive: boolean
}) {
  'use no memo'

  const messages = useComponentMessages(popoverMessages)
  let content = children

  // native without teleport
  const parentContexts = usePortalParentContexts(context.popoverScope)
  if (parentContexts) {
    content = (
      <RepropagateParentContexts {...parentContexts}>{content}</RepropagateParentContexts>
    )
  }

  if (!isWeb && passThrough) return content

  return (
    <Portal
      passThrough={passThrough}
      stackZIndex
      zIndex={zIndex}
      hidden={!visuallyActive}
      {...(isWeb && modal && { accessibilityViewIsModal: open && !passThrough })}
      {...(!isWeb && {
        accessibilityViewIsModal: open && !passThrough,
        accessibilityElementsHidden: !open,
        onRequestClose: () => {
          if (context.disableDismissable || disableEscape) return
          context.onOpenChange(false, 'press')
        },
      })}
    >
      {/* forceClassName avoids forced re-mount renders for some reason... see the HeadMenu as you change tints a few times */}
      {/* without this you'll see the site menu re-rendering. It must be something in wrapping children in Theme */}
      {!!open && !context.breakpointActive && (!isWeb || modal) && (
        <YStack
          position="absolute"
          inset={0}
          {...(!isWeb &&
            !context.disableDismissable && { 'aria-label': messages['popover.close'] })}
          onPress={
            context.disableDismissable
              ? undefined
              : composeEventHandlers(onPress as any, context.onOpenToggle)
          }
        />
      )}

      {/* i removed a hardcoded StackZIndex because Portal has it internally now with useStackedZIndex + ZIndexHardcoded */}
      {content}
    </Portal>
  )
}

/* -----------------------------------------------------------------------------------------------*/

type PopoverContentImplElement = GetRef<typeof PopperContent>

export type PopoverContentImplProps = Omit<
  PopperContentProps,
  keyof FrameFocusCaptureProps
> &
  Omit<
    DismissableProps,
    | 'onDismiss'
    | 'children'
    | 'branches'
    | 'onPointerDownCapture'
    | keyof FrameFocusCaptureProps
  > &
  FrameFocusCaptureProps & {
    /**
     * Rather than mount the content immediately, mounts it in a useEffect
     * inside a startTransition to clear the main thread
     */
    lazyMount?: boolean

    /**
     * Used to force mounting when more control is needed. Useful when
     * controlling animation with React animation libraries. Matches Dialog:
     * disables part presence gating so the content is always mounted.
     */
    forceMount?: boolean

    /**
     * Whether focus should be trapped within the `Popover`
     * @default false
     */
    trapFocus?: FocusScopeProps['trapped']

    /**
     * Whether popover should not focus contents on open
     * @default false
     */
    disableFocusScope?: boolean

    /**
     * Event handler called when auto-focusing on open. Can be canceled.
     */
    onOpenAutoFocus?: FocusScopeProps['onMountAutoFocus']

    /**
     * Event handler called when auto-focusing on close. Can be canceled.
     */
    onCloseAutoFocus?: FocusScopeProps['onUnmountAutoFocus'] | false

    enableRemoveScroll?: boolean

    /**
     * Performance - if never going to use feature can permanently disable
     */
    alwaysDisable?: {
      focus?: boolean
      'remove-scroll'?: boolean
      dismiss?: boolean
    }
  }

type PopoverContentImplInteralProps = PopoverContentImplProps & {
  context: PopoverContextValue
  open: boolean
  setIsFullyHidden: React.Dispatch<React.SetStateAction<boolean>>
}

// AnimatePresence retains an exiting element with its last set of props.
// Context still follows the current open state throughout that retained tree.
const PopoverInteractionState = React.createContext(false)

const PopoverContentImpl = createRefComponent<
  PopoverContentImplElement,
  PopoverContentImplInteralProps
>(function PopoverContentImpl(props, forwardedRef) {
  const {
    trapFocus,
    scope,
    onOpenAutoFocus,
    onCloseAutoFocus,
    disableFocusScope,
    onEscapeKeyDown,
    onPointerDownOutside,
    onFocusOutside,
    onInteractOutside,
    children,
    enableRemoveScroll,
    setIsFullyHidden,
    lazyMount,
    forceUnmount,
    forceMount,
    context,
    open,
    alwaysDisable,
    ...contentProps
  } = props

  delete contentProps.disableOutsidePointerEvents
  const { disableDismissable } = context
  // A lazy Animate subtree can attach its panel after the opening effect.
  // Observe the mounted host so that focus follows the panel in either order.
  const [nativeTarget, setNativeTarget] =
    React.useState<PopoverContentImplElement | null>(null)
  const nativeRef = useComposedRefs(forwardedRef, setNativeTarget)
  usePopoverFocus(
    !!open && !context.breakpointActive && !disableFocusScope && !alwaysDisable?.focus,
    nativeTarget,
    context.triggerRef,
    onOpenAutoFocus,
    onCloseAutoFocus
  )
  const keepChildrenMounted = context.keepChildrenMounted || forceMount

  const handleExitComplete = React.useCallback(() => {
    setIsFullyHidden?.(true)
  }, [setIsFullyHidden])

  const contents = (
    <ResetPresence disable={context.breakpointActive}>{children}</ResetPresence>
  )

  const handleDismiss = React.useCallback<NonNullable<DismissableProps['onDismiss']>>(
    (details) => {
      if (context.closeReasonRef) {
        context.closeReasonRef.current =
          details.reason === 'escape-key' ? 'escape-key' : 'dismiss'
      }
      context.onOpenChange(false, 'press')
    },
    [context]
  )

  const wrapWebInteractions = (active: boolean) => {
    let child = contents
    if (!context.breakpointActive) {
      if (!alwaysDisable?.focus) {
        child = (
          <FocusScope
            loop={trapFocus !== false}
            enabled={active && !disableFocusScope}
            forceUnmount={!active}
            trapped={active && trapFocus}
            onMountAutoFocus={onOpenAutoFocus}
            onUnmountAutoFocus={onCloseAutoFocus === false ? undefined : onCloseAutoFocus}
          >
            {child}
          </FocusScope>
        )
      }
      if (!alwaysDisable?.['remove-scroll']) {
        child = (
          <RemoveScroll enabled={!!enableRemoveScroll && active}>{child}</RemoveScroll>
        )
      }
    }
    return wrapDismissable(child, active)
  }

  const directSlot = contentProps.asChild && !context.breakpointActive
  const dismissSlot = !isWeb && directSlot
  const wrapDismissable = (child: React.ReactElement, active = open) =>
    context.breakpointActive || alwaysDisable?.dismiss ? (
      child
    ) : (
      <Dismissable
        branches={context.branches}
        forceUnmount={
          disableDismissable || (isWeb && !active) || (forceUnmount ?? !active)
        }
        onEscapeKeyDown={onEscapeKeyDown}
        onPointerDownOutside={onPointerDownOutside}
        onFocusOutside={onFocusOutside}
        onInteractOutside={onInteractOutside}
        onDismiss={handleDismiss}
      >
        {child}
      </Dismissable>
    )
  // A slotted panel needs its own child as the host. Keep the native
  // Escape scope outside that panel so the child still receives its ref.
  const panel = (
    <PopperContent
      scope={scope}
      key={context.contentId}
      data-state={getState(open)}
      id={context.contentId}
      ref={isWeb ? forwardedRef : nativeRef}
      passThrough={context.breakpointActive}
      {...contentProps}
    >
      {directSlot ? (
        children
      ) : (
        <PortalAdaptSafe context={context}>
          {isWeb ? (
            <PopoverInteractionState.Consumer>
              {wrapWebInteractions}
            </PopoverInteractionState.Consumer>
          ) : (
            wrapDismissable(contents)
          )}
        </PortalAdaptSafe>
      )}
    </PopperContent>
  )
  const animated = (
    <Animate
      type="presence"
      present={Boolean(open)}
      keepChildrenMounted={Boolean(keepChildrenMounted)}
      onExitComplete={handleExitComplete}
      lazyMount={lazyMount}
      passThrough={context.breakpointActive}
    >
      {dismissSlot ? wrapDismissable(panel) : panel}
    </Animate>
  )
  return isWeb ? (
    <PopoverInteractionState.Provider value={open}>
      {animated}
    </PopoverInteractionState.Provider>
  ) : (
    animated
  )
})

/* -------------------------------------------------------------------------------------------------
 * PopoverClose
 * -----------------------------------------------------------------------------------------------*/

export type PopoverCloseProps = ScopedPopoverProps<YStackProps>

export const PopoverClose = createRefComponent<ThestralUIElement, PopoverCloseProps>(
  function PopoverClose(props: ScopedPopoverProps<PopoverCloseProps>, forwardedRef) {
    const { scope, className, ...rest } = props
    const context = usePopoverContext(scope)
    const messages = useComponentMessages(popoverMessages)
    return (
      <YStack
        {...(!rest.accessibilityLabel &&
          !rest['aria-label'] &&
          !rest.accessibilityLabelledBy &&
          !rest['aria-labelledby'] &&
          getPressLabelProps(rest.children, messages['popover.close']))}
        {...rest}
        ref={forwardedRef}
        className={`is_PopoverClose ${className || ''}`.trim()}
        onPress={composeEventHandlers(props.onPress as any, () =>
          context?.onOpenChange?.(false, 'press')
        )}
      />
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * PopoverArrow
 * -----------------------------------------------------------------------------------------------*/

export type PopoverArrowProps = PopperArrowProps

export const PopoverArrow = createStyledHOC(
  PopperArrowFrame,
  function PopoverArrow(props: PopperArrowExtraProps, forwardedRef) {
    const { scope, className, ...rest } = props as PopperArrowProps
    const context = usePopoverContext(scope)
    const isAdapted = useAdaptIsActive(context.adaptScope)

    if (isAdapted || (context.native && !isWeb)) {
      return null
    }

    return (
      <PopperArrow
        scope={scope}
        className={`is_PopoverArrow ${className || ''}`.trim()}
        {...rest}
        ref={forwardedRef}
      />
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * Popover
 * -----------------------------------------------------------------------------------------------*/

type Rect = {
  x: number
  y: number
  width: number
  height: number
}

export type Popover = {
  anchorTo: (rect: Rect) => void
  toggle: () => void
  open: () => void
  close: () => void
  setOpen: (open: boolean) => void
}

export type PopoverScrollViewProps = ScrollViewProps & {
  scope?: string
}

const PopoverScrollView = createRefComponent<ScrollView, PopoverScrollViewProps>(
  ({ scope, ...props }, ref) => {
    const context = usePopoverContext(scope)

    return (
      <ScrollView
        ref={ref}
        // when adapted, no pointer events!
        pointerEvents={context.breakpointActive ? 'none' : undefined}
        scrollEnabled={!context.breakpointActive}
        passThrough={context.breakpointActive}
        {...props}
      />
    )
  }
)

// only should be used here at root, the rest should get it from props
const DEFAULT_SCOPE = ''

export const Popover = withStaticProperties(
  createRefComponent<Popover, PopoverProps>(function Popover(
    { scope = DEFAULT_SCOPE, ...props },
    ref
  ) {
    const id = React.useId()
    const adaptScope = `PopoverAdapt${scope}`
    const { open: openProp, defaultOpen, onOpenChange } = props
    const viaRef = React.useRef<PopoverVia>(undefined)
    const closeReasonRef = React.useRef<OpenChangeReason | undefined>(undefined)
    // how the popover last went from closed to open, for the press-after-hover rule
    const openedViaRef = React.useRef<PopoverVia>(undefined)

    // open state lives here (above AdaptParent) so the Adapt handoff can drive
    // the adapted Sheet's open/close and unmount timing directly, mirroring Dialog
    const [open, setOpen] = useControllableState({
      prop: openProp,
      defaultProp: defaultOpen || false,
      onChange: (val) => {
        onOpenChange?.(val, viaRef.current)
      },
    })

    const handleOpenChange = useEvent((val: boolean, via?: PopoverVia): void => {
      viaRef.current = via
      if (val && !open) openedViaRef.current = via
      setOpen(val)
    })

    // track open popovers for closeOpenPopovers()
    React.useEffect(() => {
      if (!open) return
      const active = openPopovers()
      active.add(setOpen)
      return () => {
        active.delete(setOpen)
      }
    }, [open, setOpen])

    return (
      <AdaptParent
        scope={adaptScope}
        adaptChildren={props.children}
        state={{ overlay: { panel: PopoverContent, children: props.children } }}
        open={open}
        onOpenChange={(next) => {
          if (next || !props.disableDismissable) handleOpenChange(next, 'press')
        }}
      >
        <PopoverInner
          adaptScope={adaptScope}
          ref={ref}
          id={id}
          scope={scope}
          open={open}
          setOpen={setOpen}
          handleOpenChange={handleOpenChange}
          closeReasonRef={closeReasonRef}
          openedViaRef={openedViaRef}
          {...props}
        />
      </AdaptParent>
    )
  }),
  {
    Anchor: PopoverAnchor,
    Arrow: PopoverArrow,
    Trigger: PopoverTrigger,
    Content: PopoverContent,
    Close: PopoverClose,
    Adapt,
    ScrollView: PopoverScrollView,
    FocusScope: FocusScopeController,
  }
)

const PopoverInner = createRefComponent<
  Popover,
  PopoverProps & {
    id: string
    adaptScope: string
    open: boolean
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
    handleOpenChange: (open: boolean, via?: PopoverVia) => void
    closeReasonRef: React.RefObject<OpenChangeReason | undefined>
    openedViaRef: React.RefObject<PopoverVia | undefined>
  }
>(function PopoverInner(props, forwardedRef) {
  const {
    children,
    scope = DEFAULT_SCOPE,
    keepChildrenMounted: keepChildrenMountedProp,
    hoverable,
    native,
    anchorID,
    disableFocus = !hoverable,
    disableDismissable,
    stayInFrame = true,
    resize = !isWeb || !!stayInFrame,
    zIndex,
    id,
    adaptScope,
    open,
    setOpen,
    handleOpenChange,
    closeReasonRef,
    openedViaRef,
    ...restProps
  } = props
  delete restProps.defaultOpen
  delete restProps.onOpenChange

  const triggerRef = React.useRef<ThestralUIElement>(null)
  const [hasCustomAnchor, setHasCustomAnchor] = React.useState(false)

  // Defer closed content until hydration. An open popup already has to mount,
  // so use the persistent presence tree immediately. Switching presence trees
  // mid-measurement can leave Floating UI positioning a detached, zero-width node.
  const [lazyMounted, setLazyMounted] = React.useState(false)
  React.useEffect(() => {
    if (keepChildrenMountedProp !== 'lazy') return
    React.startTransition(() => setLazyMounted(true))
  }, [keepChildrenMountedProp])
  const keepChildrenMounted =
    keepChildrenMountedProp === 'lazy'
      ? open || lazyMounted
      : Boolean(keepChildrenMountedProp)

  const isAdapted = useAdaptIsActive(adaptScope)

  const floatingContext = useFloatingContext({
    open,
    // floating passes a string via ('hover'), widen at this boundary
    setOpen: handleOpenChange as (val: boolean, type?: string) => void,
    closeReasonRef,
    disable: isAdapted,
    hoverable,
    disableFocus,
  })

  const [anchorTo, setAnchorToRaw] = React.useState<Rect>()

  const setAnchorTo = useCreateShallowSetState(
    setAnchorToRaw as any
  ) as typeof setAnchorToRaw

  React.useImperativeHandle(forwardedRef, () => ({
    anchorTo: setAnchorTo,
    toggle: () => setOpen((prev) => !prev),
    open: () => setOpen(true),
    close: () => setOpen(false),
    setOpen,
  }))

  const contentId = React.useId()

  const onOpenToggle = useEvent(() => {
    if (open && isAdapted) {
      return
    }
    // like floating-ui's stickIfOpen: pressing the trigger of a popover the hover
    // opened keeps it open, and the next press closes it. Without this the result
    // depended on whether the hover open committed before the click.
    if (open && hoverable && openedViaRef.current === 'hover') {
      openedViaRef.current = 'press'
      return
    }
    closeReasonRef.current = open ? 'reference-press' : undefined
    handleOpenChange(!open, 'press')
  })

  const onCustomAnchorAdd = React.useCallback(() => setHasCustomAnchor(true), [])
  const onCustomAnchorRemove = React.useCallback(() => setHasCustomAnchor(false), [])

  const contents = (
    <Popper
      open={open}
      passThrough={isAdapted}
      scope={scope}
      stayInFrame={stayInFrame}
      resize={resize}
      {...restProps}
    >
      <PopoverContextProvider
        scope={scope}
        open={open}
        onOpenChange={handleOpenChange}
        native={!!shouldRenderNativePlatform(native)}
        anchorID={anchorID}
        onOpenToggle={onOpenToggle}
        triggerRef={triggerRef}
        id={id}
        contentId={contentId}
        hasCustomAnchor={hasCustomAnchor}
        onCustomAnchorAdd={onCustomAnchorAdd}
        onCustomAnchorRemove={onCustomAnchorRemove}
        anchorTo={anchorTo}
        adaptScope={adaptScope}
        breakpointActive={isAdapted}
        keepChildrenMounted={keepChildrenMounted}
        disableDismissable={disableDismissable}
        hoverable={hoverable}
        closeReasonRef={closeReasonRef}
      >
        <NativePopoverPlacement.Provider
          value={{
            placement: restProps.placement,
            offset: restProps.offset,
            hovered: isWeb && !!hoverable && openedViaRef.current === 'hover',
          }}
        >
          {children}
        </NativePopoverPlacement.Provider>
      </PopoverContextProvider>
    </Popper>
  )

  let result = (
    <>
      {isWeb ? (
        <FloatingOverrideContext.Provider value={floatingContext}>
          {contents}
        </FloatingOverrideContext.Provider>
      ) : (
        contents
      )}
    </>
  )

  if (zIndex !== undefined) {
    return (
      <PopoverZIndexContext.Provider value={zIndex}>
        {result}
      </PopoverZIndexContext.Provider>
    )
  }

  return result
})

/* -----------------------------------------------------------------------------------------------*/

function getState(open: boolean) {
  return open ? 'open' : 'closed'
}
