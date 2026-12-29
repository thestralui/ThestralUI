import {
  observePosition,
  restorePopupSize,
  applyPopupSize,
  publishPopupSize,
  type PopupSize,
} from './positionObserver'
import { flushSync } from './flushSync'
import {
  physicalPlacementFor,
  transformOriginFor,
  usePositionCallbacks,
  bindPositionHooks,
} from './usePosition'
import { useComposedRefs } from '@thestralui/compose-refs'
import { isWeb as runtimeIsWeb, useIsomorphicLayoutEffect } from '@thestralui/constants'
import type { ThestralUIElement, ViewProps } from '@thestralui/core'
import {
  createStyledHOC,
  getTokenValue,
  type Token,
  LayoutMeasurementController,
  View as ThestralUIView,
  createRefComponent,
  createStyledContext,
  registerLayoutNode,
  styled,
  useEvent,
} from '@thestralui/core'
import type { Placement, Strategy } from './contracts/positioning'
import type { PopupTriggerMap } from '@thestralui/floating'
import { FloatingOverrideContext } from '@thestralui/floating'
import type {
  Coords,
  Middleware,
  MiddlewareState,
  OffsetOptions,
  ReferenceType,
  SizeOptions,
  UseFloatingReturn,
} from '@thestralui/floating'
import {
  arrow,
  flip,
  getOverflowAncestors,
  hide as hideMiddleware,
  offset as offsetFn,
  platform,
  shift,
  size as sizeMiddleware,
} from '@thestralui/floating'
import { startTransition } from '@thestralui/start-transition'
import * as React from 'react'
import { useDirection } from '@thestralui/use-direction'

import {
  getAnchorPressProps,
  useFloating,
  useRepositionOnNative,
} from './useRepositionOnNative'

const isWeb =
  process.env.THESTRALUI_TARGET === 'web' ||
  (process.env.THESTRALUI_TARGET !== 'native' && runtimeIsWeb)

// A portaled trigger and its floating content may belong to different windows.
function isDomElement(node: unknown): node is Element {
  if (!isWeb || typeof Element === 'undefined') return false
  const owner = (node as Node | null)?.ownerDocument?.defaultView
  return node instanceof (owner?.Element ?? Element)
}

function isHtmlElement(node: unknown): node is HTMLElement {
  if (!isWeb || typeof HTMLElement === 'undefined') return false
  const owner = (node as Node | null)?.ownerDocument?.defaultView
  return node instanceof (owner?.HTMLElement ?? HTMLElement)
}

type ShiftProps = typeof shift extends (options: infer Opts) => void ? Opts : never
type FlipProps = typeof flip extends (options: infer Opts) => void ? Opts : never

/* -------------------------------------------------------------------------------------------------
 * Popper
 * -----------------------------------------------------------------------------------------------*/

export type PopperContextShared = {
  open: boolean
  hasFloating: boolean
  arrowStyle?: Partial<Coords> & {
    centerOffset: number
  }
  placement?: Placement
  arrowRef: React.Ref<ThestralUIElement>
  onArrowSize?: (val: number) => void
  transformOrigin?: { x: string; y: string }
}

export type PopperContextValue = UseFloatingReturn & PopperContextShared

export const PopperContextFast = createStyledContext<PopperContextValue>(
  // since we always provide this we can avoid setting here
  {},
  'Popper__'
)

// The original export was callable. Keep those factory overloads on a
// separate function so the shared context creator stays untouched.
export const PopperPositionContext: typeof createStyledContext &
  Pick<
    typeof PopperContextFast,
    'context' | 'Provider' | 'Consumer' | 'useStyledContext'
  > = Object.assign(createStyledContext.bind(null), {
  context: PopperContextFast.context,
  Provider: PopperContextFast.Provider,
  Consumer: PopperContextFast.Consumer,
  useStyledContext: PopperContextFast.useStyledContext,
})

export const { useStyledContext: usePopperContext, Provider: PopperProviderFast } =
  PopperContextFast

export type PopperContextSlowValue = Pick<
  UseFloatingReturn,
  'getReferenceProps' | 'update' | 'refs'
> & {
  onHoverReference?: (event: any) => void
  onLeaveReference?: () => void
  triggerElements?: PopupTriggerMap
}

export const PopperContextSlow = createStyledContext<PopperContextSlowValue>(
  // since we always provide this we can avoid setting here
  {},
  'PopperSlow__'
)

export const { useStyledContext: usePopperContextSlow, Provider: PopperProviderSlow } =
  PopperContextSlow

// handles both slow and fast:
export const PopperProvider = ({
  scope,
  children,
  ...context
}: PopperContextValue & { scope?: string; children?: React.ReactNode }) => {
  const slowContext = usePositionCallbacks(context)

  return (
    <PopperProviderFast scope={scope} {...context}>
      <PopperProviderSlow scope={scope} {...slowContext}>
        {children}
      </PopperProviderSlow>
    </PopperProviderFast>
  )
}

export type PopperProps = {
  /**
   * Popper is a component used by other components to create interfaces, so scope is required
   * For example Popover uses it internally and sets a default "POPOVER_SCOPE".
   */
  scope?: string

  /**
   * Optional, will disable measuring updates when open is false for better performance
   * */
  open?: boolean

  children?: React.ReactNode

  /**
   * Determine the preferred placement of the content in relation to the trigger
   */
  placement?: Placement

  /**
   * Shifts content along either axis to stay within the viewport.
   * Pass an object to override shift options (mainAxis, crossAxis, padding, etc).
   * Defaults: { mainAxis: true, crossAxis: true, padding: 10 }
   * @see https://floating-ui.com/docs/shift
   */
  stayInFrame?: ShiftProps | boolean

  /**
   * Allows content to switch sides when space is limited.
   * @see https://floating-ui.com/docs/flip
   */
  allowFlip?: FlipProps | boolean

  /**
   * Resizes the content to fix inside the screen when space is limited
   * @see https://floating-ui.com/docs/size
   */
  resize?: boolean | Omit<SizeOptions, 'apply'>

  /**
   * Choose between absolute or fixed positioning
   */
  strategy?: Strategy

  /**
   * Move the content away from the trigger
   * @see https://floating-ui.com/docs/offset
   */
  offset?: OffsetOptions

  disableRTL?: boolean

  passThrough?: boolean
}

const checkFloating =
  process.env.THESTRALUI_TARGET === 'native'
    ? {
        name: 'checkFloating',
        fn(data: any) {
          return {
            data: {
              hasFloating: !!data.rects.floating.width,
            },
          }
        },
      }
    : undefined

export type PopperSetupOptions = {
  disableRTL?: boolean
}

const setupOptions: PopperSetupOptions = {}

export function setupPopper(options?: PopperSetupOptions) {
  Object.assign(setupOptions, options)
}

const transformOriginMiddleware = (arrowSize: number): Middleware => ({
  name: 'transformOrigin',
  options: arrowSize,
  fn({ placement, rects, middlewareData: { arrow } }) {
    return { data: transformOriginFor(placement, rects.floating, arrow, arrowSize) }
  },
})

// replaces floating-ui's autoUpdate with thestralui's batched IO measurement loop
// keeps scroll/resize listeners for immediate response, but replaces per-element
// ResizeObserver + IntersectionObserver with the shared layoutOnAnimationFrame loop
function thestraluiAutoUpdate(
  reference: ReferenceType,
  floating: HTMLElement,
  update: () => void
): () => void {
  return observePosition(
    floating,
    update,
    () => (isHtmlElement(reference) ? registerLayoutNode(reference, update) : undefined),
    () => [
      ...(isDomElement(reference) ? getOverflowAncestors(reference) : []),
      ...getOverflowAncestors(floating),
    ],
    isDomElement
  )
}

// Floating UI compares callbacks by source text. A new closure can have
// identical source but capture different geometry, so include its identity
// in the middleware dependencies when rebuilding a derived option.
function derivedDependencies(value: unknown) {
  return typeof value === 'function' ? [Symbol()] : undefined
}

export function Popper(props: PopperProps) {
  const {
    children,
    strategy = 'absolute',
    placement = 'bottom',
    stayInFrame = true,
    // Shift alone can put an edge popup directly over its trigger. Prefer
    // the opposite side when it fits, before clamping to the viewport.
    allowFlip = isWeb && !!stayInFrame,
    offset,
    disableRTL,
    passThrough,
    open,
    scope,
  } = props

  // JavaScript callers may supply Floating UI's derivable size options.
  const resize = props.resize as
    | PopperProps['resize']
    | ((state: MiddlewareState) => Omit<SizeOptions, 'apply'>)
  const [arrowEl, setArrow] = React.useState<any>(null)
  const [arrowSize, setArrowSize] = React.useState(0)
  const offsetOptions = offset ?? arrowSize
  const resizeState = React.useRef<PopupSize | null>(null)
  const resizeEnabled = React.useRef(false)
  useIsomorphicLayoutEffect(() => {
    resizeEnabled.current = !!resize && !passThrough
    return () => {
      resizeEnabled.current = false
      const previous = resizeState.current
      if (!previous) return
      restorePopupSize(previous)
      resizeState.current = null
    }
  }, [!!resize, passThrough])
  const applyResize = useEvent<NonNullable<SizeOptions['apply']>>(
    ({ availableHeight, availableWidth, elements }) => {
      if (!resizeEnabled.current) return
      const frame = elements.floating.firstChild
      if (!isHtmlElement(frame)) return
      applyPopupSize(resizeState, frame, availableHeight, availableWidth)
    }
  )
  const isOpen = passThrough ? false : (open ?? true)

  // freeze middleware reference when closed so floating-ui's deepEqual trivially
  // passes (same object) and skips computePosition on re-renders while closed.
  // unlike swapping to [], this retains the last good middleware so cached
  // position data (offset, arrow, transformOrigin) stays correct for reopen.
  const middleware = React.useMemo(
    () =>
      [
        // order matters: offset first, then flip, then shift, then arrow
        offsetFn(offsetOptions, derivedDependencies(offsetOptions)),
        allowFlip
          ? flip(
              typeof allowFlip === 'boolean' ? {} : allowFlip,
              derivedDependencies(allowFlip)
            )
          : (null as any),
        // NOTE: shift's axis terminology is reversed vs flip/offset:
        // for top/bottom placements: mainAxis = horizontal, crossAxis = vertical
        // for left/right placements: mainAxis = vertical, crossAxis = horizontal
        // Even after flipping, neither side may fit a viewport-wide reference.
        stayInFrame
          ? shift(
              typeof stayInFrame === 'function'
                ? (state) => ({
                    padding: 10,
                    mainAxis: true,
                    crossAxis: true,
                    ...stayInFrame(state),
                  })
                : {
                    padding: 10,
                    mainAxis: true,
                    crossAxis: true,
                    ...(typeof stayInFrame === 'object' ? stayInFrame : null),
                  },
              derivedDependencies(stayInFrame)
            )
          : (null as any),
        arrowEl ? arrow({ element: arrowEl }) : (null as any),
        !isWeb && resize
          ? {
              name: 'viewportBounds',
              options: derivedDependencies(resize) ?? resize,
              async fn(state: MiddlewareState) {
                const { platform, elements } = state
                const rect = await platform.getClippingRect({
                  element: elements.floating,
                  boundary: 'clippingAncestors',
                  rootBoundary: 'viewport',
                  strategy: 'absolute',
                })
                const padding =
                  typeof resize === 'function'
                    ? resize(state).padding
                    : typeof resize === 'object'
                      ? resize.padding
                      : undefined
                const amount = typeof padding === 'number' ? padding : 10
                return {
                  data: {
                    maxWidth: Math.max(0, rect.width - amount * 2),
                    maxHeight: Math.max(0, rect.height - amount * 2),
                  },
                }
              },
            }
          : null,
        checkFloating,
        isWeb ? hideMiddleware() : null,
        process.env.THESTRALUI_TARGET !== 'native' && resize
          ? sizeMiddleware(
              typeof resize === 'function'
                ? (state) => ({
                    padding:
                      typeof stayInFrame === 'object' ? (stayInFrame.padding ?? 10) : 10,
                    ...resize(state),
                    apply: applyResize,
                  })
                : {
                    padding:
                      typeof stayInFrame === 'object' ? (stayInFrame.padding ?? 10) : 10,
                    ...(typeof resize === 'object' && resize),
                    apply: applyResize,
                  },
              derivedDependencies(resize)
            )
          : (null as any),
        // Add size middleware for CSS custom properties (web only)
        process.env.THESTRALUI_TARGET !== 'native'
          ? sizeMiddleware({
              apply({ elements, rects, availableWidth, availableHeight }) {
                publishPopupSize(
                  elements.floating,
                  rects.reference,
                  availableWidth,
                  availableHeight
                )
              },
            })
          : (null as any),
        // Transform origin middleware (web only)
        process.env.THESTRALUI_TARGET !== 'native'
          ? transformOriginMiddleware(arrowSize)
          : (null as any),
      ].filter(Boolean),
    [offsetOptions, allowFlip, stayInFrame, arrowEl, arrowSize, resize, applyResize]
  )
  const [closedMiddleware, setClosedMiddleware] = React.useState<Middleware[]>(
    isOpen ? middleware : []
  )
  if (isOpen && middleware !== closedMiddleware) setClosedMiddleware(middleware)

  // The native Floating UI platform has no isRTL hook. Resolve logical
  // alignment here, leaving vertical start/end on side placements unchanged.
  const direction = useDirection()
  const mirror = !isWeb && direction === 'rtl' && !(disableRTL ?? setupOptions.disableRTL)
  const physicalPlacement = physicalPlacementFor(placement, mirror)
  const floating = useFloating({
    open: isOpen,
    strategy,
    placement: physicalPlacement,
    sameScrollView: false, // this only takes effect on native
    whileElementsMounted: !isOpen ? undefined : thestraluiAutoUpdate,
    platform:
      (disableRTL ?? setupOptions.disableRTL)
        ? {
            ...platform,
            isRTL(_element) {
              return false
            },
          }
        : platform,
    middleware: isOpen ? middleware : closedMiddleware,
  })

  const { middlewareData } = floating

  useRepositionOnNative(floating.update, passThrough)

  return (
    <PopperProvider
      scope={scope}
      arrowRef={setArrow}
      arrowStyle={middlewareData.arrow}
      onArrowSize={setArrowSize}
      hasFloating={middlewareData.checkFloating?.hasFloating}
      transformOrigin={
        middlewareData.transformOrigin as PopperContextValue['transformOrigin']
      }
      open={isOpen}
      {...floating}
    >
      {/* reset FloatingOverrideContext so it doesn't leak into nested Poppers —
          each Popper consumes the override for its own useFloating, children
          should not inherit it (e.g. a Menu inside a Tooltip's tree) */}
      <FloatingOverrideContext.Provider value={null}>
        {children}
      </FloatingOverrideContext.Provider>
    </PopperProvider>
  )
}

/* -------------------------------------------------------------------------------------------------
 * PopperAnchor
 * -----------------------------------------------------------------------------------------------*/

type PopperAnchorRef = ThestralUIElement

export type PopperAnchorExtraProps = {
  virtualRef?: React.RefObject<any>
  scope?: string
}
export type PopperAnchorProps = ViewProps

function isAnchorEventPrevented(event: { defaultPrevented?: boolean }) {
  return event.defaultPrevented || ('isCanceled' in event && event.isCanceled)
}

const { useAnchorReference, useAnchoredPanel } = bindPositionHooks({
  isWeb,
  isReference: isDomElement,
  commit: flushSync,
  transition: startTransition,
  useIsomorphicLayoutEffect,
  useEvent,
  scheduleLayout,
})

export const PopperAnchor = createStyledHOC(
  ThestralUIView,
  function PopperAnchor(props: PopperAnchorExtraProps, forwardedRef) {
    const { virtualRef, scope, ...rest } = props
    const context = usePopperContextSlow(scope)
    const { getReferenceProps, refs } = context
    const ref = React.useRef<PopperAnchorRef>(null)
    const { registerTrigger, safeSetReference, followRemount, positionAnchor } =
      useAnchorReference(context, scope, ref, virtualRef)
    const refProps =
      getReferenceProps?.({
        ...rest,
        ref,
      }) || null

    const interactionProps = refProps ?? rest

    const isScopedWeb = isWeb && scope
    const pointerEntry = React.useRef<{
      defaultPrevented?: boolean
      pointerType?: string
    } | null>(null)
    const composedRefs = useComposedRefs(
      forwardedRef,
      ref,
      registerTrigger,
      virtualRef ? undefined : scope ? followRemount : safeSetReference
    )

    return (
      <ThestralUIView
        {...rest}
        {...refProps}
        ref={composedRefs}
        {...(scope &&
          !virtualRef &&
          getAnchorPressProps(interactionProps, () => {
            if (ref.current) refs.setReference(ref.current as Element)
          }))}
        {...(isScopedWeb && {
          onPointerEnter: (e) => {
            pointerEntry.current = e
            interactionProps.onPointerEnter?.(e)
          },
          onFocus: (e) => {
            interactionProps.onFocus?.(e)
            if (isAnchorEventPrevented(e)) return
            if (virtualRef) return

            // keyboard activation must position against the focused trigger too.
            positionAnchor(e.currentTarget, false)
          },
          // scoped poppers with multiple triggers: set the reference on
          // mouseEnter so floating-ui positions relative to the hovered
          // trigger, not the last one rendered.
          //
          // flushSync is critical here: without it, setReference batches
          // with React's async state updates and the arrow/content position
          // computes against the OLD reference element. this causes the
          // arrow to flash at x=0 (top-left) during trigger switches.
          // flushSync forces synchronous commit so update() below reads
          // the correct reference element immediately.
          onMouseEnter: (e) => {
            const pointer = pointerEntry.current
            pointerEntry.current = null
            interactionProps.onMouseEnter?.(e)
            // Firefox dispatches a compatibility mouse entry after a tap
            // without the sourceCapabilities flag available in Chromium.
            if (pointer?.pointerType === 'touch') return
            if (isAnchorEventPrevented(e) || (pointer && isAnchorEventPrevented(pointer)))
              return
            const anchorProps = rest as ViewProps
            // asChild consumers (including Menu.Trigger) put their guard on
            // the child rather than on the anchor's interaction props.
            if (
              !pointer &&
              anchorProps.asChild &&
              React.isValidElement<ViewProps>(anchorProps.children)
            ) {
              anchorProps.children.props.onPointerEnter?.(e as any)
              if (isAnchorEventPrevented(e)) return
            }
            if (!pointer) interactionProps.onPointerEnter?.(e)
            if (isAnchorEventPrevented(e) || virtualRef) return

            if (positionAnchor(e.currentTarget, true) && refProps) {
              context.onHoverReference?.(e.nativeEvent)
            }
          },
          onMouseLeave: (e) => {
            pointerEntry.current = null
            context.onLeaveReference?.()
            interactionProps.onMouseLeave?.(e)
          },
        })}
      />
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * PopperContent
 * -----------------------------------------------------------------------------------------------*/

type PopperContentElement = ThestralUIElement

export type PopperContentProps = ViewProps & {
  scope?: string
  /**
   * Enable smooth animation when the content position changes (e.g., when flipping sides)
   */
  animatePosition?: boolean | 'even-when-repositioning'
  passThrough?: boolean
}

export const PopperContentFrame = styled(ThestralUIView, {
  displayName: 'PopperContent',
})

function scheduleLayout(callback: () => void) {
  const frame = requestAnimationFrame(callback)
  return () => cancelAnimationFrame(frame)
}

export const PopperContent = createRefComponent<PopperContentElement, PopperContentProps>(
  function PopperContent(props, forwardedRef) {
    // detect controlled animatePosition before destructuring. when the user passes
    // animatePosition (even with a currently-falsy value like undefined or false),
    // toggling it later must not flip 'transition' presence on the inner View - that
    // would change useComponentState's hasAnimationProp mid-life, conditionally calling
    // useAnimations/usePresence and tripping React's "Should have a queue" invariant.
    const isAnimatePosControlled = 'animatePosition' in props

    const { scope, animatePosition, children, passThrough, ...rest } = props
    const contentDirection = useDirection(
      rest.direction === 'rtl' ? 'rtl' : rest.direction === 'ltr' ? 'ltr' : undefined
    )
    const animatePos = animatePosition
    const context = usePopperContext(scope)

    const { strategy, placement, getFloatingProps, transformOrigin } = context
    const {
      safeSetFloating,
      frameProps: positionProps,
      disableAnimationProp,
    } = useAnchoredPanel(context, animatePos)
    const [disableAnimation, setDisableAnimation] = React.useState(disableAnimationProp)

    // Apply CSS transitions only after layout, so the first render does not
    // animate the frame from the origin.
    React.useEffect(() => {
      setDisableAnimation(disableAnimationProp)
    }, [disableAnimationProp])

    // Keep these keys present when animatePosition is controlled. Removing a
    // key mid-lifetime would change the inner View's animation hook count.
    const frameProps = {
      ...positionProps,
      ...(isAnimatePosControlled && {
        transition: animatePos && !disableAnimation ? rest.transition : 'none',
        animatePresence: false,
      }),
    }

    const { style, ...floatingProps } = getFloatingProps
      ? getFloatingProps(frameProps)
      : frameProps

    // The positioning host owns the dialog role and its relationships.
    // Naming just the painted inner frame leaves an unnamed dialog.
    if (isWeb && floatingProps.role === 'dialog') {
      const dialog: React.AriaAttributes = rest
      for (const key of [
        'aria-label',
        'aria-labelledby',
        'aria-describedby',
        'aria-modal',
      ] as const) {
        if (dialog[key] != null) {
          floatingProps[key] = dialog[key]
          // The forwarded frame also keeps the host props its caller supplied.
          // Only the host with the dialog role can declare itself modal.
          if (key === 'aria-modal') delete dialog[key]
        }
      }
    }

    // Compute the CSS transform-origin value from middleware data
    const transformOriginStyle =
      isWeb && transformOrigin
        ? { transformOrigin: `${transformOrigin.x} ${transformOrigin.y}` }
        : undefined

    return (
      <LayoutMeasurementController disable={!context.open}>
        <ThestralUIView
          passThrough={passThrough}
          ref={safeSetFloating}
          direction={rest.direction}
          {...(passThrough ? null : floatingProps)}
          {...(!passThrough &&
            animatePos && {
              'data-popper-animate-position': 'true',
            })}
        >
          <PopperContentFrame
            key="popper-content-frame"
            ref={forwardedRef}
            passThrough={passThrough}
            {...(!passThrough && {
              'data-placement': placement,
              'data-strategy': strategy,
              ...style,
              ...transformOriginStyle,
              ...(!isWeb && context.middlewareData?.viewportBounds),
              ...(!isWeb && { direction: contentDirection }),
              ...rest,
            })}
          >
            {children}
          </PopperContentFrame>
        </ThestralUIView>
      </LayoutMeasurementController>
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * PopperArrow
 * -----------------------------------------------------------------------------------------------*/

export type PopperArrowExtraProps = {
  offset?: number
  /** arrow size in px */
  size?: number
  scope?: string
  /**
   * Enable smooth animation when the arrow position changes
   */
  animatePosition?: boolean
}

export type PopperArrowProps = ViewProps & PopperArrowExtraProps

export const PopperArrowFrame = styled(ThestralUIView, {
  displayName: 'PopperArrow',
  position: 'relative',
})

const PopperArrowOuterFrame = styled(ThestralUIView, {
  displayName: 'PopperArrowOuter',
  position: 'absolute',
  zIndex: 1_000_000,
  pointerEvents: 'none',
  overflow: 'hidden',
  alignItems: 'center',
  justifyContent: 'center',
})

const opposites = {
  top: 'bottom',
  right: 'left',
  bottom: 'top',
  left: 'right',
} as const

type Sides = keyof typeof opposites

export const PopperArrow = createRefComponent<ThestralUIElement, PopperArrowProps>(
  function PopperArrow(propsIn, forwardedRef) {
    // see PopperContent for why we detect controlled animatePosition before destructuring
    const isAnimatePosControlled = 'animatePosition' in propsIn
    const { scope, animatePosition, transition, ...rest } = propsIn
    const { offset = 0, size: sizeProp, borderWidth = 0, ...arrowProps } = rest

    const context = usePopperContext(scope)

    // Callers resolve size tokens. An arrow without an explicit size is 7 px.
    const size = typeof sizeProp === 'number' ? sizeProp : 7

    const { placement } = context

    // Sometimes floating-ui can return NaN during orientation or screen size changes on native
    // so we explicitly force the x,y position types as a number
    const x = (context.arrowStyle?.x as number) || 0
    const y = (context.arrowStyle?.y as number) || 0

    // hide arrow until floating-ui has computed its position to prevent
    // flash at x=0 during initial render or trigger switches in hydration
    const arrowPositioned = context.arrowStyle != null

    const side = (placement?.split('-')[0] || 'top') as Sides
    const edge = opposites[side]
    const vertical = side === 'top' || side === 'bottom'
    // The clip spans two arrow widths across the anchor. Extend its nearer
    // edge by the content border so the rotated square covers the seam.
    const stroke =
      typeof borderWidth === 'string'
        ? getTokenValue(borderWidth as Token, 'space')
        : borderWidth
    const depth = size + (typeof stroke === 'number' ? stroke : 0)
    const arrowStyle: ViewProps = {
      x,
      y,
      width: vertical ? size * 2 : depth,
      height: vertical ? depth : size * 2,
      [edge]: -size - offset,
      [vertical ? 'left' : 'top']: 0,
    }
    const innerArrowStyle: ViewProps = {
      [edge]: size / 2,
      [side === 'bottom' || side === 'right' ? 'borderLeftWidth' : 'borderRightWidth']:
        borderWidth,
      [side === 'bottom' || side === 'left' ? 'borderTopWidth' : 'borderBottomWidth']:
        borderWidth,
    }

    useIsomorphicLayoutEffect(() => {
      context.onArrowSize?.(size)
      return () => context.onArrowSize?.(0)
    }, [size, context.onArrowSize])

    // outer frame to cut off for ability to have nicer shadows/borders
    return (
      <PopperArrowOuterFrame
        ref={context.arrowRef}
        {...arrowStyle}
        {...(!arrowPositioned && { opacity: 0 })}
        {...(isAnimatePosControlled && {
          // the arrow only ever moves, so its transition names `transform` and
          // nothing else: `left`/`top` have to jump with the popper, not trail it
          transition: animatePosition ? { transform: transition } : 'none',
          animatePresence: false,
        })}
      >
        <PopperArrowFrame
          ref={forwardedRef}
          width={size}
          height={size}
          {...arrowProps}
          {...innerArrowStyle}
          rotate="45deg"
        />
      </PopperArrowOuterFrame>
    )
  }
)

/* -----------------------------------------------------------------------------------------------*/
