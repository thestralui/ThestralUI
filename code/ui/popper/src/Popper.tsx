// adapted from radix-ui popper
import { flushSync } from './flushSync'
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
import type { Placement, Side, Strategy } from './contracts/positioning'
import type { PopupTriggerMap } from '@thestralui/floating'
import { FloatingOverrideContext } from '@thestralui/floating'
import type {
  Alignment,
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
  // Stable wrappers should only expose callbacks from a committed render.
  const fns = React.useRef(context)
  React.useInsertionEffect(() => {
    fns.current = context
  })

  // Stable wrapper identities let the provider reuse its context value when only
  // the underlying callbacks change.
  const [slowContext] = React.useState(
    (): PopperContextSlowValue => ({
      refs: context.refs,
      triggerElements: context.triggerElements,
      update(...a: []) {
        fns.current.update(...a)
      },
      getReferenceProps(p?: any) {
        return fns.current.getReferenceProps?.(p)
      },
      onHoverReference(e?: any) {
        ;(fns.current as any).onHoverReference?.(e)
      },
      onLeaveReference() {
        ;(fns.current as any).onLeaveReference?.()
      },
    })
  )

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
    const [side, align = 'center'] = placement.split('-') as [Side, Alignment?]
    const vertical = side === 'top' || side === 'bottom'
    const hidden = arrow?.centerOffset !== 0
    const size = hidden ? 0 : arrowSize
    const cross = hidden
      ? { start: '0%', center: '50%', end: '100%' }[align]
      : `${(arrow[vertical ? 'x' : 'y'] ?? 0) + size / 2}px`
    const edge =
      side === 'top' || side === 'left'
        ? rects.floating[vertical ? 'height' : 'width'] + size
        : -size
    const main = `${edge}px`
    return { data: vertical ? { x: cross, y: main } : { x: main, y: cross } }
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
  // initial position
  update()

  // schedule a second update after layout/scroll events settle (e.g. focus-
  // triggered scrolls that cause flip corrections)
  let rafId = requestAnimationFrame(() => {
    update()
    rafId = 0
  })

  // Positioning moves the floating node, so only observe the reference's position.
  const releaseReference = isHtmlElement(reference)
    ? registerLayoutNode(reference, update)
    : undefined

  // watch the floating element's SIZE (not position). when content changes
  // while open (e.g. a shared tooltip swapping labels), the floating rect
  // resizes and the computed x/y are stale — without this the bubble sits
  // off-center until some unrelated event triggers an update. ResizeObserver
  // only fires on size changes, and our own position writes are transforms
  // (no layout size change), so this cannot loop like watching the rect would.
  let sizeObserver: ResizeObserver | undefined
  if (typeof ResizeObserver !== 'undefined') {
    let lastSize: DOMRectReadOnly | undefined
    sizeObserver = new ResizeObserver((entries) => {
      const size = entries.at(-1)?.contentRect
      if (!size) return
      const changed =
        lastSize && (size.width !== lastSize.width || size.height !== lastSize.height)
      lastSize = size
      if (changed) update()
    })
    sizeObserver.observe(floating)
  }

  const refAncestors = isDomElement(reference) ? getOverflowAncestors(reference) : []
  const ancestors = new Set([...refAncestors, ...getOverflowAncestors(floating)])
  for (const node of ancestors) node.addEventListener('scroll', update, { passive: true })
  // Floating UI returns both owner windows and their visual viewports,
  // including those across an iframe boundary. Resize does not bubble.
  for (const node of ancestors) {
    if (!isDomElement(node)) node.addEventListener('resize', update)
  }

  return () => {
    if (rafId) cancelAnimationFrame(rafId)
    releaseReference?.()
    sizeObserver?.disconnect()
    for (const node of ancestors) node.removeEventListener('scroll', update)
    for (const node of ancestors) {
      if (!isDomElement(node)) node.removeEventListener('resize', update)
    }
  }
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
  const resizeState = React.useRef<{
    frame: HTMLElement
    maxHeight: string
    maxWidth: string
    appliedWidth?: string
    appliedHeight?: string
  } | null>(null)
  const resizeEnabled = React.useRef(false)
  useIsomorphicLayoutEffect(() => {
    resizeEnabled.current = !!resize && !passThrough
    return () => {
      resizeEnabled.current = false
      const previous = resizeState.current
      if (!previous) return
      const { frame, maxHeight, maxWidth } = previous
      if (frame.style.maxWidth === previous.appliedWidth) frame.style.maxWidth = maxWidth
      if (frame.style.maxHeight === previous.appliedHeight)
        frame.style.maxHeight = maxHeight
      resizeState.current = null
    }
  }, [!!resize, passThrough])
  const applyResize = useEvent<NonNullable<SizeOptions['apply']>>(
    ({ availableHeight, availableWidth, elements }) => {
      if (!resizeEnabled.current) return
      const frame = elements.floating.firstChild
      if (!isHtmlElement(frame)) return
      if (resizeState.current?.frame !== frame) {
        const { maxHeight, maxWidth } = frame.style
        resizeState.current = { frame, maxHeight, maxWidth }
      }
      // Read the authored limits without our last write, including class
      // and media rules. Remember inline changes made while the popup is open.
      const saved = resizeState.current
      if (frame.style.maxWidth === saved.appliedWidth)
        frame.style.maxWidth = saved.maxWidth
      else saved.maxWidth = frame.style.maxWidth
      if (frame.style.maxHeight === saved.appliedHeight)
        frame.style.maxHeight = saved.maxHeight
      else saved.maxHeight = frame.style.maxHeight
      const style = frame.ownerDocument.defaultView?.getComputedStyle(frame)
      const cap = (limit: string | undefined, available: number) => {
        const space = `${Math.max(0, available)}px`
        return limit && limit !== 'none' ? `min(${limit}, ${space})` : space
      }
      const maxWidth = cap(style?.maxWidth, availableWidth)
      const maxHeight = cap(style?.maxHeight, availableHeight)
      Object.assign(frame.style, { maxWidth, maxHeight })
      saved.appliedWidth = frame.style.maxWidth
      saved.appliedHeight = frame.style.maxHeight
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
                const { width: anchorWidth, height: anchorHeight } = rects.reference
                function setSize(name: string, value: number) {
                  elements.floating.style.setProperty(
                    `--thestralui-popper-${name}`,
                    `${value}px`
                  )
                }
                setSize('available-width', availableWidth)
                setSize('available-height', availableHeight)
                setSize('anchor-width', anchorWidth)
                setSize('anchor-height', anchorHeight)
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
  const physicalPlacement =
    mirror && /^(bottom|top)-/.test(placement)
      ? (placement.replace(/(start|end)$/, (side) =>
          side === 'start' ? 'end' : 'start'
        ) as Placement)
      : placement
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

export const PopperAnchor = createStyledHOC(
  ThestralUIView,
  function PopperAnchor(props: PopperAnchorExtraProps, forwardedRef) {
    const { virtualRef, scope, ...rest } = props
    const context = usePopperContextSlow(scope)
    const { getReferenceProps, refs, update } = context
    const ref = React.useRef<PopperAnchorRef>(null)
    const triggerId = React.useId()

    // Track the actual host lifetime, including an asChild replacement
    // that does not remount PopperAnchor.
    const registerTrigger = React.useCallback(
      (node: PopperAnchorRef | null) => {
        if (!isWeb || !scope || !context.triggerElements) return
        if (isDomElement(node)) context.triggerElements.add(triggerId, node)
        else context.triggerElements.delete(triggerId)
      },
      [scope, triggerId, context.triggerElements]
    )

    // Ref objects are stable even when callers replace their virtual point.
    // Read after refs attach and never install a physical host over the point.
    const lastVirtual = React.useRef<{ refs: typeof refs; node: unknown } | null>(null)
    useIsomorphicLayoutEffect(() => {
      if (!virtualRef) {
        lastVirtual.current = null
        return
      }
      const node = virtualRef.current
      if (lastVirtual.current?.refs === refs && lastVirtual.current?.node === node) return
      lastVirtual.current = { refs, node }
      refs.setReference(node)
      update()
    })

    const refProps =
      getReferenceProps?.({
        ...rest,
        ref,
      }) || null

    const interactionProps = refProps ?? rest

    // Wrap setReference in startTransition to avoid React #185 (setState during render)
    const safeSetReference = React.useCallback(
      (node: any) => {
        startTransition(() => {
          refs.setReference(node)
        })
      },
      // it was refs.setRefernce but its stable and refs is undefined on server
      [refs]
    )

    // Select the first scoped anchor before any interaction. Hold its
    // identity through ref cycling, but release a genuinely removed host.
    const lastNodeRef = React.useRef<unknown>(null)
    const followRemount = React.useCallback(
      (node: unknown) => {
        const previous = lastNodeRef.current
        if (!refs.reference || virtualRef) return
        if (!node) {
          queueMicrotask(() => {
            if (!ref.current && previous && refs.reference.current === previous) {
              refs.setReference(null)
            }
          })
          return
        }
        lastNodeRef.current = node
        if (
          !refs.reference.current ||
          (previous && previous !== node && refs.reference.current === previous)
        ) {
          refs.setReference(node as Element)
          update()
        }
      },
      [refs, update, virtualRef]
    )

    function positionAnchor(currentTarget: EventTarget | null, sync: boolean) {
      const node = currentTarget ?? ref.current
      if (!isDomElement(node)) return false
      if (sync) flushSync(() => refs.setReference(node))
      else refs.setReference(node)
      update()
      return true
    }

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

    const {
      strategy,
      placement,
      refs,
      x,
      y,
      getFloatingProps,
      isPositioned,
      transformOrigin,
      update,
    } = context

    // keep update() accessible inside safeSetFloating without adding it as a dep
    const updateRef = React.useRef(update)
    updateRef.current = update

    // ref callback: call refs.setFloating directly (no startTransition) so floating-ui's
    // state update runs synchronously and position is computed on mount.
    // note: ref callbacks fire during the commit phase, not render, so calling setState
    // here is safe - React batches it for the next commit.
    //
    // when animatePosition=true, disableAnimation state changes cycle the DOM node
    // (null then re-mount). we block all null calls here to prevent floating-ui from
    // losing its reference mid-cycle; genuine unmount is handled by the useEffect below.
    // for same-node cycling (transition prop change without remount), refs.setFloating
    // is a no-op in floating-ui (same-node guard), so we call update() to force recompute.
    const lastNodeRef = React.useRef<any>(null)
    const { floating: floatingRef, setFloating } = refs
    const safeSetFloating = React.useCallback(
      (node: any) => {
        const isNewNode = node !== lastNodeRef.current
        if (node) {
          lastNodeRef.current = node
          setFloating(node)
          if (!isNewNode) {
            // same node re-appeared (prop cycling without remount):
            // refs.setFloating is a no-op, so force position recompute
            updateRef.current?.()
          }
        }
        // null calls are blocked: cycling nulls are transient, genuine unmount
        // is handled by the useEffect cleanup below
      },
      [setFloating]
    )

    // clear floating-ui's reference when the component genuinely unmounts.
    // IMPORTANT: useEffect cleanup is deferred — when PopperContent remounts
    // (e.g. animation prop cycling), the new instance's ref callback fires
    // BEFORE this cleanup runs. without the guard, we'd null out the ref that
    // the new instance just set, causing all subsequent update() calls to
    // early-return (the "stuck tooltip" bug).
    const releaseFloating = React.useCallback(() => {
      const ourNode = lastNodeRef.current
      if (ourNode && floatingRef.current === ourNode) setFloating(null)
      lastNodeRef.current = null
    }, [floatingRef, setFloating])
    React.useEffect(() => releaseFloating, [releaseFloating])

    // React Native Floating UI has no isPositioned flag. Its measurement
    // middleware supplies readiness, independently of the coordinates.
    const positioned = isPositioned ?? context.hasFloating
    const [needsMeasure, setNeedsMeasure] = React.useState(animatePos)

    useIsomorphicLayoutEffect(() => {
      if (needsMeasure && positioned) {
        setNeedsMeasure(false)
      }
    }, [needsMeasure, positioned])

    // track whether we've ever been positioned. floating-ui resets isPositioned
    // to false when open changes to false (e.g. hoverable safePolygon briefly
    // closing). without this, the brief close disables animation and causes
    // position jumps when the popover reopens at the new trigger.
    const hasBeenPositioned = React.useRef(false)
    const lastGoodPosition = React.useRef({ x: 0, y: 0 })
    if (positioned || x !== 0 || y !== 0) {
      // always track the latest computed position so that when a new reference
      // is set while closed (e.g. content → gap → different trigger), the
      // effectiveX/Y fallback uses the fresh position, not the stale one
      lastGoodPosition.current = { x, y }
      if (positioned) {
        hasBeenPositioned.current = true
      }
    }

    // use the last known good position when floating-ui provides 0,0.
    // this happens in two cases:
    // 1. close/reopen cycle: isPositioned resets to false
    // 2. trigger switch: reference element changes, floating-ui briefly
    //    provides x=0,y=0 while isPositioned is still true, causing the
    //    animation driver to animate toward (0,0) for 2-3 frames
    const brieflyZero = !positioned && hasBeenPositioned.current && x === 0 && y === 0
    const effectiveX = brieflyZero ? lastGoodPosition.current.x : x
    const effectiveY = brieflyZero ? lastGoodPosition.current.y : y

    const hide =
      (!hasBeenPositioned.current && effectiveX === 0 && effectiveY === 0) ||
      (context.open && !isWeb && !positioned) ||
      (context.open &&
        isWeb &&
        (context.middlewareData?.hide?.referenceHidden ||
          context.elements?.reference === null))

    // An anchored panel can receive mount autofocus in the same commit
    // that registers it with Floating UI, before computePosition resolves.
    // Do not let a panel still waiting at the first paint stay interactive.
    const [awaitedLayout, setAwaitedLayout] = React.useState(false)
    useIsomorphicLayoutEffect(() => {
      if (!isWeb || !hide || !context.open || awaitedLayout) return
      const frame = requestAnimationFrame(() => setAwaitedLayout(true))
      return () => cancelAnimationFrame(frame)
    }, [hide, context.open, awaitedLayout])
    const unanchored = !refs.reference?.current && !context.elements?.reference

    const disableAnimationProp =
      // if they want to animate also when re-positioning allow it
      animatePos === 'even-when-repositioning'
        ? needsMeasure
        : (!hasBeenPositioned.current && !positioned) || needsMeasure

    const [disableAnimation, setDisableAnimation] = React.useState(disableAnimationProp)

    // set in an effect so we apply the css transition only after the element is positioned,
    // not on the first render (which would animate from y=0 to the actual position)
    React.useEffect(() => {
      setDisableAnimation(disableAnimationProp)
    }, [disableAnimationProp])

    const positionProps = hide
      ? {} // omit x/y when hiding - prevents motion driver from animating from origin
      : { x: effectiveX || 0, y: effectiveY || 0 }

    // Native Floating UI measures a new host only once. A lazy child can
    // change the frame without replacing its host or moving the anchor.
    const measured = React.useRef<{ width: number; height: number } | null>(null)
    const onFrameLayout = useEvent(
      (event: { nativeEvent: { layout: { width: number; height: number } } }) => {
        const { width, height } = event.nativeEvent.layout
        const previous = measured.current
        if (previous && previous.width === width && previous.height === height) return
        measured.current = { width, height }
        update?.()
      }
    )

    const frameProps = {
      ref: safeSetFloating,
      ...(!isWeb && context.open && { onLayout: onFrameLayout }),
      ...positionProps,
      top: 0,
      ...(isWeb ? { left: 0 } : { start: 0, direction: 'ltr' as const }),
      position: strategy,
      opacity: hide ? 0 : 1,
      ...(hide && {
        pointerEvents: 'none' as const,
        // Inert removes a clipped web panel and its entire subtree from
        // hit testing, focus and the browser accessibility tree. Explicitly
        // remove an unanchored panel's ARIA relationships as well.
        ...((!isWeb || unanchored) && { 'aria-hidden': true }),
        ...(isWeb && (unanchored || awaitedLayout || positioned) && { inert: true }),
      }),
      // when animatePosition is controlled by the user, always emit these keys with
      // safe no-op values (transition: 'none') so the inner View's hook count
      // stays stable across animatePos toggles. animatePresence must always be
      // false here too, to short-circuit usePresence consistently.
      ...(isAnimatePosControlled && {
        // `none` keeps the styles applied while turning transitions off, letting
        // the element move to its position silently before animations start
        transition: animatePos && !disableAnimation ? rest.transition : 'none',
        animatePresence: false,
      }),
    }

    // outer frame because we explicitly don't want animation to apply to this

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

    // TODO: get rid! at the very least move up to Popover and simplify
    // arrow px used to be size-token * 0.52 - 11.5, but the offset zeroes every
    // v6 token (size 2 is 8px: 8 * 0.52 - 11.5 < 0), so call sites pass
    // round(token * 0.52) instead: v6 2 -> 4, v6 3 -> 6, v5-site 4 -> 23.
    // the bare default matches the old output for a mid v5 size (36 * 0.52 - 11.5 ≈ 7)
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
