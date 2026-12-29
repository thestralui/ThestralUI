import * as React from 'react'
import type {
  Placement,
  Side,
  Strategy,
} from '../../../../contracts/src/overlay/positioning'

interface PositionCallbacks<Refs, Triggers, Props> {
  refs: Refs
  triggerElements?: Triggers
  update(): void
  getReferenceProps?(props?: any): Props
  onHoverReference?(event: unknown): void
  onLeaveReference?(): void
}

export function usePositionCallbacks<Refs, Triggers, Props>(
  context: PositionCallbacks<Refs, Triggers, Props>
) {
  // Stable wrappers should only expose callbacks from a committed render.
  const fns = React.useRef(context)
  React.useInsertionEffect(() => {
    fns.current = context
  })

  // Stable wrapper identities let the provider reuse its context value when only
  // the underlying callbacks change.
  const [slowContext] = React.useState(() => ({
    refs: context.refs,
    triggerElements: context.triggerElements,
    update(...a: []) {
      fns.current.update(...a)
    },
    getReferenceProps(p?: any) {
      return fns.current.getReferenceProps?.(p)
    },
    onHoverReference(e?: any) {
      fns.current.onHoverReference?.(e)
    },
    onLeaveReference() {
      fns.current.onLeaveReference?.()
    },
  }))

  return slowContext
}

export function transformOriginFor(
  placement: Placement,
  floating: { width: number; height: number },
  arrow: { x?: number; y?: number; centerOffset: number } | undefined,
  arrowSize: number
) {
  const [side, align = 'center'] = placement.split('-') as [Side, ('start' | 'end')?]
  const vertical = side === 'top' || side === 'bottom'
  const hidden = arrow?.centerOffset !== 0
  const size = hidden ? 0 : arrowSize
  const cross = hidden
    ? { start: '0%', center: '50%', end: '100%' }[align]
    : `${(arrow[vertical ? 'x' : 'y'] ?? 0) + size / 2}px`
  const edge =
    side === 'top' || side === 'left'
      ? floating[vertical ? 'height' : 'width'] + size
      : -size
  const main = `${edge}px`
  return vertical ? { x: cross, y: main } : { x: main, y: cross }
}

// Logical alignment changes on horizontal edges only.
export function physicalPlacementFor(placement: Placement, mirror: boolean) {
  return mirror && /^(bottom|top)-/.test(placement)
    ? (placement.replace(/(start|end)$/, (side) =>
        side === 'start' ? 'end' : 'start'
      ) as Placement)
    : placement
}

interface Anchor<Host> {
  refs: {
    reference?: React.RefObject<unknown>
    setReference(node: Host | null): void
  }
  triggerElements?: { add(id: string, host: Host): void; delete(id: string): void }
  update(): void
}

type Layout = { nativeEvent: { layout: { width: number; height: number } } }

interface Panel<Host> {
  x: number
  y: number
  open: boolean
  hasFloating: boolean
  strategy: Strategy
  isPositioned?: boolean
  update(): void
  refs: {
    floating: React.RefObject<Host | null>
    setFloating(host: Host | null): void
    reference?: React.RefObject<unknown>
  }
  middlewareData?: { hide?: { referenceHidden?: boolean } }
  elements?: { reference?: unknown }
}

export function bindPositionHooks<Host>({
  isWeb,
  isReference,
  commit,
  transition,
  useIsomorphicLayoutEffect,
  useEvent,
  scheduleLayout,
}: {
  isWeb: boolean
  isReference(node: unknown): node is Host
  commit(callback: () => void): void
  transition(callback: () => void): void
  useIsomorphicLayoutEffect: typeof React.useLayoutEffect
  useEvent(callback: (event: Layout) => void): (event: Layout) => void
  scheduleLayout(callback: () => void): () => void
}) {
  function useAnchorReference(
    context: Anchor<Host>,
    scope: string | undefined,
    ref: React.RefObject<unknown>,
    virtualRef: React.RefObject<Host> | undefined
  ) {
    const { refs, update } = context
    const triggerId = React.useId()

    // Track the actual host lifetime, including an asChild replacement
    // that does not remount PopperAnchor.
    const registerTrigger = React.useCallback(
      (node: unknown) => {
        if (!isWeb || !scope || !context.triggerElements) return
        if (isReference(node)) context.triggerElements.add(triggerId, node)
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

    // Wrap setReference in startTransition to avoid React #185 (setState during render)
    const safeSetReference = React.useCallback(
      (node: any) => {
        transition(() => {
          refs.setReference(node)
        })
      },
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
            if (!ref.current && previous && refs.reference?.current === previous) {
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
          refs.setReference(node as Host)
          update()
        }
      },
      [refs, update, virtualRef, ref]
    )

    function positionAnchor(currentTarget: unknown, sync: boolean) {
      const node = currentTarget ?? ref.current
      if (!isReference(node)) return false
      if (sync) commit(() => refs.setReference(node))
      else refs.setReference(node)
      update()
      return true
    }

    return { registerTrigger, safeSetReference, followRemount, positionAnchor }
  }

  function useAnchoredPanel<FloatingHost>(
    context: Panel<FloatingHost>,
    animatePos: boolean | 'even-when-repositioning' | undefined
  ) {
    const { strategy, refs, x, y, isPositioned, update } = context

    // keep update() accessible inside safeSetFloating without adding it as a dep
    const updateRef = React.useRef(update)
    React.useInsertionEffect(() => {
      updateRef.current = update
    }, [update])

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

    // A brief close resets readiness before the next measurement. Keep the last
    // coordinates, including trigger changes measured while the panel is closed.
    const [positions] = React.useState(() => {
      let ready = false
      let last = { x: 0, y: 0 }
      return {
        read() {
          return { ready, last }
        },
        commit(positioned: boolean, x: number, y: number) {
          if (positioned || x !== 0 || y !== 0) last = { x, y }
          if (positioned) ready = true
        },
      }
    })
    const { ready, last } = positions.read()
    React.useInsertionEffect(() => {
      positions.commit(positioned, x, y)
    }, [positions, positioned, x, y])
    const hasBeenPositioned = ready || positioned
    const brieflyZero = !positioned && ready && x === 0 && y === 0
    const effectiveX = brieflyZero ? last.x : x
    const effectiveY = brieflyZero ? last.y : y

    const hide =
      (!hasBeenPositioned && effectiveX === 0 && effectiveY === 0) ||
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
      return scheduleLayout(() => setAwaitedLayout(true))
    }, [hide, context.open, awaitedLayout])
    const unanchored = !refs.reference?.current && !context.elements?.reference

    const disableAnimationProp =
      // if they want to animate also when re-positioning allow it
      animatePos === 'even-when-repositioning'
        ? needsMeasure
        : (!hasBeenPositioned && !positioned) || needsMeasure

    const positionProps = hide
      ? {} // omit x/y when hiding - prevents motion driver from animating from origin
      : { x: effectiveX || 0, y: effectiveY || 0 }

    // Native Floating UI measures a new host only once. A lazy child can
    // change the frame without replacing its host or moving the anchor.
    const measured = React.useRef<{ width: number; height: number } | null>(null)
    const onFrameLayout = useEvent((event: Layout) => {
      const { width, height } = event.nativeEvent.layout
      const previous = measured.current
      if (previous && previous.width === width && previous.height === height) return
      measured.current = { width, height }
      update?.()
    })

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
    }

    return { safeSetFloating, frameProps, disableAnimationProp }
  }

  return { useAnchorReference, useAnchoredPanel }
}
