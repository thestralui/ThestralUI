import { checkedRuntime } from '../../../runtime/runtime'
import { observeTooltipScroll } from '../../../runtime/ports/tooltip'
import type { OpenChangeReason } from '../../../runtime/overlay/positioning'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { styled } from '../../../styling/styled'

import {
  FloatingDelayGroup,
  useDelayGroupContext,
  type Delay,
} from '../../../runtime/overlay/positioning'
import type { NativeValue } from '../../../../../core/src/controls/platform'
import type { ThestralUIElement } from '../../../styling/types/types'
import { useEvent } from '../../../runtime/event'
import { FloatingOverrideContext } from '../../../runtime/overlay/positioning'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import type {
  PopoverAnchorProps,
  PopoverContentProps,
  PopoverTriggerProps,
} from '../popover'
import {
  PopoverAnchor,
  PopoverArrow,
  PopoverContent,
  PopoverContextProvider,
  PopoverTrigger,
  useFloatingContext,
} from '../popover'
import type { PopperArrowProps, PopperProps } from '../../../behaviors/positioning/Popper'
import { Popper, PopperContentFrame } from '../../../behaviors/positioning/Popper'
import { useControllableState } from '../../../hooks/use-controllable-state'
import * as React from 'react'

const TOOLTIP_SCOPE = ''

export type TooltipScopes = string

type ScopedProps<P> = Omit<P, 'scope'> & { scope?: TooltipScopes }

export type TooltipContentProps = ScopedProps<PopoverContentProps>

const TooltipContentFrame = styled(PopperContentFrame, {
  name: 'TooltipContent',
  paddingHorizontal: '2.5',
  paddingVertical: '1',
  borderRadius: '2',
})

const TooltipInstantContext = React.createContext(false)

// warning: setting to createStyledHOC causes issues with themes across portal roots

// performance: avoid 2 components we never use
const ALWAYS_DISABLE_TOOLTIP = {
  focus: true,
  'remove-scroll': true,
  // it's nice to hit escape to hide a tooltip
  // dismiss: true
} as const

const TooltipContent = createStyledHOC(
  TooltipContentFrame,
  (props: TooltipContentProps, ref) => {
    const preventAnimation = React.useContext(PreventTooltipAnimationContext)
    const isInstant = React.useContext(TooltipInstantContext)
    const zIndexFromContext = React.useContext(TooltipZIndexContext)

    return (
      <PopoverContent
        scope={props.scope || TOOLTIP_SCOPE}
        backgroundColor="background"
        alignItems="center"
        pointerEvents="none"
        paddingHorizontal="2.5"
        paddingVertical="1"
        borderRadius="2"
        {...(zIndexFromContext !== undefined && { zIndex: zIndexFromContext })}
        {...props}
        alwaysDisable={{
          ...(props.enableRemoveScroll ? { focus: true } : ALWAYS_DISABLE_TOOLTIP),
          ...props.alwaysDisable,
        }}
        {...(preventAnimation &&
          (isInstant
            ? { transition: null, 'data-instant': '' }
            : props.transition && {
                transition:
                  typeof props.transition === 'object'
                    ? { ...props.transition, exit: 'none' }
                    : { enter: props.transition, exit: 'none' },
              }))}
        ref={ref}
      />
    )
  },
  {
    displayName: 'Tooltip',
  }
)

const TooltipArrow = createRefComponent<ThestralUIElement, PopperArrowProps>(
  (props, ref) => {
    const { className, ...rest } = props
    return (
      <PopoverArrow
        scope={props.scope || TOOLTIP_SCOPE}
        className={`is_Tooltip ${className || ''}`.trim()}
        ref={ref}
        {...rest}
      />
    )
  }
)

export type TooltipProps = ScopedProps<
  PopperProps & {
    native?: NativeValue<'mobile' | 'ios' | 'android'>
    open?: boolean
    children?: React.ReactNode
    onOpenChange?: (open: boolean) => void
    focus?: {
      enabled?: boolean
      visibleOnly?: boolean
    }
    groupId?: string
    restMs?: number
    delay?:
      | number
      | {
          open?: number
          close?: number
        }
    disableAutoCloseOnScroll?: boolean
    /**
     * z-index for the tooltip portal. Use this when tooltips need to appear
     * above other portaled content like dialogs.
     */
    zIndex?: number
  }
>

const PreventTooltipAnimationContext = React.createContext(false)
const TooltipZIndexContext = React.createContext<number | undefined>(undefined)

export const TooltipGroup = ({
  children,
  delay = 0,
  preventAnimation = false,
  timeoutMs,
}: {
  children?: React.ReactNode
  delay?: Delay
  preventAnimation?: boolean
  timeoutMs?: number
}) => {
  const fixed = typeof delay === 'number' ? delay : undefined
  const open = typeof delay === 'object' ? delay.open : undefined
  const close = typeof delay === 'object' ? delay.close : undefined
  const groupDelay = React.useMemo(() => fixed ?? { open, close }, [fixed, open, close])
  return (
    <PreventTooltipAnimationContext.Provider value={preventAnimation}>
      <FloatingDelayGroup timeoutMs={timeoutMs} delay={groupDelay}>
        {children}
      </FloatingDelayGroup>
    </PreventTooltipAnimationContext.Provider>
  )
}

export const closeOpenTooltips = () => {
  checkedRuntime().overlay?.tooltips?.forEach((close) => close(false))
}

function TooltipComponent(props: TooltipProps) {
  // hooks inside useFloatingFn confuse the React Compiler
  'use no memo'

  const {
    children,
    native,
    delay: delayProp,
    restMs: restMsProp,
    onOpenChange: onOpenChangeProp,
    focus,
    open: openProp,
    disableAutoCloseOnScroll,
    stayInFrame = true,
    resize = !!stayInFrame,
    zIndex,
    scope = TOOLTIP_SCOPE,
    ...restProps
  } = props
  // The mobile renderer consumes this option. Keep it off the web popper.
  void native
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const closeReasonRef = React.useRef<OpenChangeReason | undefined>(undefined)
  const [hasCustomAnchor, setHasCustomAnchor] = React.useState(false)
  const { delay: delayGroup, setCurrentId, currentId } = useDelayGroupContext()
  // Use delayProp if explicitly provided, otherwise fall back to group delay or default 400
  const delay = delayProp !== undefined ? delayProp : (delayGroup ?? 400)
  const restMs = restMsProp ?? (typeof delay === 'number' ? delay : 0)
  const [open, setOpen] = useControllableState({
    prop: openProp,
    defaultProp: false,
    onChange: onOpenChangeProp,
  })
  const autoId = React.useId()
  const id = props.groupId ?? autoId

  const [isInstant, setIsInstant] = React.useState(false)

  if (!open && isInstant) setIsInstant(false)

  // Group ownership follows a committed opening. A controlled owner can
  // reject the request without disturbing a different member's active hint.
  React.useLayoutEffect(() => {
    if (open) setCurrentId(id)
  }, [id, open, setCurrentId])

  const onOpenChange = useEvent((openVal: boolean) => {
    if (openVal) {
      if (currentId != null && currentId !== id) {
        setIsInstant(true)
      } else {
        setIsInstant(false)
      }
    } else {
      setIsInstant(false)
    }
    setOpen(openVal)
  })

  // Manual dismissal is independent of the optional scroll listener.
  React.useEffect(() => {
    if (!open) return
    const runtime = checkedRuntime()
    runtime.overlay ??= {}
    const active = (runtime.overlay.tooltips ??= new Set())
    active.add(setOpen)
    const stop = !disableAutoCloseOnScroll
      ? observeTooltipScroll(triggerRef.current, () => setOpen(false))
      : undefined
    return () => {
      active.delete(setOpen)
      stop?.()
    }
  }, [open, disableAutoCloseOnScroll, setOpen])

  // use the shared floating context from popover — gives us multi-trigger
  // hover coordination (onHoverReference/onLeaveReference + grace period)
  // and safePolygon for free
  const floatingContext = useFloatingContext({
    open,
    setOpen: onOpenChange,
    closeReasonRef,
    disable: false,
    disableFocus: false,
    hoverable: { mouseOnly: true },
    role: 'tooltip',
    focus,
    groupId: id,
    delay,
    restMs,
  })

  const onCustomAnchorAdd = React.useCallback(() => setHasCustomAnchor(true), [])
  const onCustomAnchorRemove = React.useCallback(() => setHasCustomAnchor(false), [])
  const contentId = React.useId()

  const content = (
    <FloatingOverrideContext.Provider value={floatingContext}>
      <Popper
        scope={scope}
        allowFlip
        stayInFrame={stayInFrame}
        resize={resize}
        open={open}
        {...restProps}
      >
        <PopoverContextProvider
          scope={scope}
          contentId={contentId}
          triggerRef={triggerRef}
          open={open}
          onOpenChange={setOpen}
          closeReasonRef={closeReasonRef}
          onOpenToggle={voidFn}
          hasCustomAnchor={hasCustomAnchor}
          onCustomAnchorAdd={onCustomAnchorAdd}
          onCustomAnchorRemove={onCustomAnchorRemove}
        >
          {children}
        </PopoverContextProvider>
      </Popper>
    </FloatingOverrideContext.Provider>
  )

  return (
    <TooltipZIndexContext.Provider value={zIndex}>
      <TooltipInstantContext.Provider value={isInstant}>
        {content}
      </TooltipInstantContext.Provider>
    </TooltipZIndexContext.Provider>
  )
}

const TooltipTrigger = createRefComponent(function TooltipTrigger(
  props: ScopedProps<PopoverTriggerProps>,
  ref: any
) {
  const { scope, ...rest } = props
  return <PopoverTrigger {...rest} scope={scope || TOOLTIP_SCOPE} ref={ref} />
})

const TooltipAnchor = createRefComponent(function TooltipAnchor(
  props: ScopedProps<PopoverAnchorProps>,
  ref: any
) {
  const { scope, ...rest } = props
  return <PopoverAnchor {...rest} scope={scope || TOOLTIP_SCOPE} ref={ref} />
})

export const Tooltip = withStaticProperties(TooltipComponent, {
  Anchor: TooltipAnchor,
  Arrow: TooltipArrow,
  Content: TooltipContent,
  Trigger: TooltipTrigger,
})

const voidFn = () => {}
