// forked from radix-ui
// https://github.com/radix-ui/primitives/blob/cfd8dcba5fa6a0e751486af418d05a7b88a7f541/packages/react/dismissable-layer/src/DismissableLayer.tsx#L324

import { useComposedRefs } from '@thestralui/compose-refs'
import {
  Slot,
  ThestralUIElement,
  View,
  composeEventHandlers,
  createChangeEventDetails,
  createRefComponent,
  useIsomorphicLayoutEffect,
} from '@thestralui/core'
import { nextDismissalOrder, registerDismissal, ownsDismissal } from './dismissalOrder'
import { useEscapeKeydown } from '@thestralui/use-escape-keydown'
import { useEvent } from '@thestralui/use-event'
import * as React from 'react'
import * as ReactDOM from 'react-dom'

import type { DismissableBranchProps, DismissableProps } from './DismissableProps'

export function dispatchDiscreteCustomEvent<E extends CustomEvent>(
  target: E['target'],
  event: E
) {
  if (target) ReactDOM.flushSync(() => target.dispatchEvent(event))
}

/* -------------------------------------------------------------------------------------------------
 * Dismissable
 * -----------------------------------------------------------------------------------------------*/

function consumeEscapeRelease(view: Window) {
  const clear = () => {
    view.removeEventListener('keyup', release, true)
    view.removeEventListener('keydown', clear, true)
    view.removeEventListener('blur', clear)
  }
  const release = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    clear()
  }
  view.addEventListener('keyup', release, true)
  view.addEventListener('keydown', clear, true)
  view.addEventListener('blur', clear)
}

const DISMISSABLE_LAYER_NAME = 'Dismissable'
const CONTEXT_UPDATE = 'dismissable.update'

const originalBodyPointerEvents = new WeakMap<Document, string>()
const order = new WeakMap<HTMLElement, number>()
function orderedLayers(layers: Set<HTMLElement>, doc: Document | undefined) {
  return Array.from(layers)
    .filter((node) => node.ownerDocument === doc)
    .sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0))
}

// global layer tracking
const globalLayers = new Set<HTMLElement>()
const layerChangeListeners = new Set<() => void>()

// track if any layer has disableOutsidePointerEvents - only then do we need position updates
let layersWithPointerEventsDisabledCount = 0

function notifyLayerChange() {
  for (const listener of layerChangeListeners) {
    listener()
  }
}

/**
 * returns the number of active dismissable layers
 * useful for non-React contexts (e.g. escape key handlers)
 */
export function getDismissableLayerCount(): number {
  return globalLayers.size
}

/**
 * debug helper - logs what elements are registered as dismissable layers
 */
export function debugDismissableLayers(): HTMLElement[] {
  const layers = Array.from(globalLayers)
  if (process.env.NODE_ENV !== 'production') {
    console.log('[Dismissable] Active layers:', layers.length, layers)
  }
  return layers
}

/**
 * hook that returns true when any dismissable layer is active
 * re-renders when the state changes
 * uses module-level globals, not React context, so works anywhere in tree
 */
export function useHasDismissableLayers(): boolean {
  return (
    React.useSyncExternalStore(
      subscribeToLayerChanges,
      getDismissableLayerCount,
      getDismissableLayerCount
    ) > 0
  )
}

function subscribeToLayerChanges(listener: () => void) {
  layerChangeListeners.add(listener)
  return () => {
    layerChangeListeners.delete(listener)
  }
}

const DismissableContext = React.createContext({
  layers: new Set<HTMLElement>(),
  layersWithOutsidePointerEventsDisabled: new Set<HTMLElement>(),
  branches: new Set<HTMLElement>(),
})

/**
 * hook to check if a DOM element is inside an active dismissable layer
 * useful for custom escape handling - if inside a dismissable, you may want to defer
 */
export function useIsInsideDismissable(ref: React.RefObject<HTMLElement | null>) {
  const context = React.useContext(DismissableContext)
  const [isInside, setIsInside] = React.useState(false)

  React.useEffect(() => {
    const check = () => {
      const el = ref.current
      if (!el) {
        setIsInside(false)
        return
      }
      for (const layer of context.layers) {
        if (layer.contains(el)) {
          setIsInside(true)
          return
        }
      }
      setIsInside(false)
    }

    check()
    const doc = ref.current?.ownerDocument
    doc?.addEventListener(CONTEXT_UPDATE, check)
    return () => doc?.removeEventListener(CONTEXT_UPDATE, check)
  }, [context.layers, ref])

  return isInside
}

/**
 * hook to check if there are dismissable layers above a given element
 * returns the count of layers that are ancestors of the element
 */
export function useDismissableLayersAbove(ref: React.RefObject<HTMLElement | null>) {
  const context = React.useContext(DismissableContext)
  const [count, setCount] = React.useState(0)

  React.useEffect(() => {
    const check = () => {
      const el = ref.current
      if (!el) {
        setCount(0)
        return
      }
      let above = 0
      for (const layer of context.layers) {
        if (layer.contains(el)) {
          above++
        }
      }
      setCount(above)
    }

    check()
    const doc = ref.current?.ownerDocument
    doc?.addEventListener(CONTEXT_UPDATE, check)
    return () => doc?.removeEventListener(CONTEXT_UPDATE, check)
  }, [context.layers, ref])

  return count
}

// This implementation always attaches the layer to a DOM host.
type LayerCaptureProps = Pick<
  DismissableProps,
  'onFocusCapture' | 'onBlurCapture' | 'onPointerDownCapture'
>
type LayerHostProps = Omit<React.ComponentProps<typeof View>, keyof LayerCaptureProps> &
  LayerCaptureProps

const Dismissable = createRefComponent<
  HTMLElement,
  DismissableProps & { asChild?: boolean }
>((props, forwardedRef) => {
  const {
    disableOutsidePointerEvents = false,
    forceUnmount,
    onEscapeKeyDown,
    onPointerDownOutside,
    onFocusOutside,
    onInteractOutside,
    onDismiss,
    asChild,
    children,
    branches: branchesProp,
    ...layerProps
  } = props
  const Comp = (asChild ? Slot : View) as React.ComponentType<LayerHostProps>
  const context = React.useContext(DismissableContext)
  const [node, setNode] = React.useState<HTMLElement | null>(null)
  const [, force] = React.useState({})
  const composedRefs = useComposedRefs<HTMLElement | null>(forwardedRef, setNode)
  const attachLayer = React.useCallback(
    (host: ThestralUIElement | null) =>
      composedRefs(host && 'getAttribute' in host ? host : null),
    [composedRefs]
  )
  // A slotted host can be replaced without opening a new layer.
  const opened = React.useMemo(
    () => (forceUnmount ? 0 : nextDismissalOrder()),
    [forceUnmount]
  )
  const doc = node?.ownerDocument
  const layers = orderedLayers(context.layers, doc)

  const highestLayerWithOutsidePointerEventsDisabled = orderedLayers(
    context.layersWithOutsidePointerEventsDisabled,
    doc
  ).at(-1)
  const highestLayerWithOutsidePointerEventsDisabledIndex =
    highestLayerWithOutsidePointerEventsDisabled
      ? layers.indexOf(highestLayerWithOutsidePointerEventsDisabled)
      : -1

  const index = node ? layers.indexOf(node) : -1
  const isBodyPointerEventsDisabled = !!highestLayerWithOutsidePointerEventsDisabled
  const isPointerEventsEnabled =
    index >= highestLayerWithOutsidePointerEventsDisabledIndex

  // An explicit pointer-events:auto on a child overrides an inherited none.
  // Inert also prevents hit testing in that subtree. An ancestor of an active
  // nested layer must remain interactive so it cannot inert the layer itself.
  useIsomorphicLayoutEffect(() => {
    if (
      !node ||
      !highestLayerWithOutsidePointerEventsDisabled ||
      isPointerEventsEnabled ||
      node.contains(highestLayerWithOutsidePointerEventsDisabled) ||
      node.hasAttribute('inert')
    )
      return
    node.setAttribute('inert', '')
    return () => node.removeAttribute('inert')
  }, [node, highestLayerWithOutsidePointerEventsDisabled, isPointerEventsEnabled])

  const isCurrent = useEvent(
    () => !!node && !forceUnmount && orderedLayers(context.layers, doc).at(-1) === node
  )
  const isBranch = (target: HTMLElement) =>
    [...context.branches, ...(branchesProp ?? [])].some((branch) =>
      branch.contains(target)
    )

  const pointerDownOutside = usePointerDownOutside(doc, isCurrent, (event) => {
    const target = event.target as HTMLElement
    if (!isCurrent() || !isPointerEventsEnabled || isBranch(target)) return
    const details = createChangeEventDetails('outside-press', event, event.target, {
      interaction: 'pointer' as const,
    })
    onPointerDownOutside?.(details)
    onInteractOutside?.(details)
    if (!details.isCanceled) onDismiss?.(details)
  })

  const focusOutside = useFocusOutside(doc, (event) => {
    const target = event.target as HTMLElement
    if (!isCurrent() || isBranch(target)) return
    // browser focus fixup can move focus to an ancestor of this layer (e.g. the
    // native <dialog> element when its inner active element blurs). an ancestor
    // gaining focus is not the user focusing elsewhere — never dismiss for it
    if (node && target.contains(node)) return
    const details = createChangeEventDetails('focus-out', event, event.target, {
      interaction: 'focus' as const,
    })
    onFocusOutside?.(details)
    onInteractOutside?.(details)
    if (!details.isCanceled) onDismiss?.(details)
  })

  useEscapeKeydown((event) => {
    if (!doc || event.defaultPrevented || !isCurrent() || !ownsDismissal(doc, opened))
      return
    const details = createChangeEventDetails('escape-key', event, event.target)
    onEscapeKeyDown?.(details)
    if (!details.isCanceled && onDismiss) {
      // consuming the escape prevents native defaults (exiting fullscreen etc),
      // matching the pre-details behavior. a canceled dismiss leaves the native
      // event alone; handlers that self-close call preventDefault themselves
      event.preventDefault()
      // Some external modal hosts (including React Native Web) listen on
      // keyup. Consume the matching release even if this layer unmounts now.
      if (node?.closest('[aria-modal="true"]') && doc.defaultView) {
        consumeEscapeRelease(doc.defaultView)
      }
      onDismiss(details)
    }
  }, doc)

  /**
   * Creation-order layer tracking. This effect only runs on mount/unmount (and
   * when the node itself changes), NOT when `disableOutsidePointerEvents`
   * toggles, so a prop change can't remove a layer from the stack and re-add it
   * at the end - the layering order stays _creation order_.
   */
  React.useEffect(() => {
    if (!node) return
    // don't add to layers when force-unmounted (dialog closed but still mounted)
    if (forceUnmount) return
    const release = registerDismissal(node.ownerDocument, opened)
    order.set(node, opened)
    context.layers.add(node)
    globalLayers.add(node)
    dispatchUpdate(node.ownerDocument)
    notifyLayerChange()
    return () => {
      release()
      context.layers.delete(node)
      globalLayers.delete(node)
      dispatchUpdate(node.ownerDocument)
      notifyLayerChange()
    }
  }, [node, forceUnmount, context, opened])

  /**
   * Pointer-events tracking. This owns SYMMETRIC add/remove of the node from
   * `layersWithOutsidePointerEventsDisabled`, the module count, and the body
   * pointer-events style. It reruns on every `disableOutsidePointerEvents`
   * transition, and the cleanup fully reverses the setup, so a true->false->true
   * toggle never leaves a stale Set entry or a divergent count.
   * Update the underlying layers in the same commit. A menu can synchronously
   * release its isolation and focus a field in the dialog beneath it.
   */
  useIsomorphicLayoutEffect(() => {
    if (!node) return
    if (forceUnmount) return
    if (!disableOutsidePointerEvents) return
    const document = node.ownerDocument
    if (!originalBodyPointerEvents.has(document)) {
      originalBodyPointerEvents.set(document, document.body.style.pointerEvents)
      document.body.style.pointerEvents = 'none'
    }
    context.layersWithOutsidePointerEventsDisabled.add(node)
    layersWithPointerEventsDisabledCount++
    dispatchUpdate(node.ownerDocument)
    notifyLayerChange()
    return () => {
      context.layersWithOutsidePointerEventsDisabled.delete(node)
      // restore the body once this was the last pointer-events-disabling layer
      if (
        !orderedLayers(context.layersWithOutsidePointerEventsDisabled, document).length
      ) {
        document.body.style.pointerEvents = originalBodyPointerEvents.get(document) ?? ''
        originalBodyPointerEvents.delete(document)
      }
      // dispatch while the count is still > 0 so other layers re-render, then
      // decrement so they observe the settled count on their next render
      dispatchUpdate(node.ownerDocument)
      notifyLayerChange()
      layersWithPointerEventsDisabledCount--
    }
  }, [node, disableOutsidePointerEvents, forceUnmount, context])

  // Subscribe in the layout phase so a layer mounted in the same commit as a
  // modal re-renders, and goes inert, before the first paint. A passive
  // subscription re-rendered a frame late, leaving the lower layer clickable.
  useIsomorphicLayoutEffect(() => {
    const handleUpdate = () => {
      // only force re-render if we need to track layer positions for pointer-events
      // this avoids N^2 re-renders when multiple dismissables mount/unmount
      if (layersWithPointerEventsDisabledCount > 0) {
        force({})
      }
    }
    doc?.addEventListener(CONTEXT_UPDATE, handleUpdate)
    if (doc) handleUpdate()
    return () => doc?.removeEventListener(CONTEXT_UPDATE, handleUpdate)
  }, [doc])

  return (
    <Comp
      {...layerProps}
      ref={attachLayer}
      {...(!asChild && {
        display: 'contents',
      })}
      pointerEvents={
        isBodyPointerEventsDisabled
          ? isPointerEventsEnabled
            ? 'auto'
            : 'none'
          : undefined
      }
      onFocusCapture={composeEventHandlers(
        props.onFocusCapture,
        focusOutside.onFocusCapture
      )}
      onBlurCapture={composeEventHandlers(
        props.onBlurCapture,
        focusOutside.onBlurCapture
      )}
      onPointerDownCapture={composeEventHandlers(
        props.onPointerDownCapture,
        pointerDownOutside.onPointerDownCapture
      )}
    >
      {children}
    </Comp>
  )
})

Dismissable.displayName = DISMISSABLE_LAYER_NAME

/* -------------------------------------------------------------------------------------------------
 * DismissableBranch
 * -----------------------------------------------------------------------------------------------*/

const BRANCH_NAME = 'DismissableBranch'

const DismissableBranch = createRefComponent<ThestralUIElement, DismissableBranchProps>(
  (props, forwardedRef) => {
    const { branches: branchesProp, ...rest } = props
    const context = React.useContext(DismissableContext)
    const ref = React.useRef<ThestralUIElement>(null)
    const composedRefs = useComposedRefs(forwardedRef, ref)

    React.useEffect(() => {
      const node = ref.current as HTMLElement | null
      if (!node) return
      // use prop-based branches if provided, otherwise fall back to global context
      const branches = branchesProp || context.branches
      if (node && branches) {
        branches.add(node)
        return () => {
          branches.delete(node)
        }
      }
    }, [branchesProp, context.branches])

    return <View asChild="except-style" {...rest} ref={composedRefs} />
  }
)

DismissableBranch.displayName = BRANCH_NAME

/* -----------------------------------------------------------------------------------------------*/

/**
 * Listens for `pointerdown` outside a react subtree. We use `pointerdown` rather than `pointerup`
 * to mimic layer dismissing behaviour present in OS.
 * Returns props to pass to the node we want to check for outside events.
 */
function usePointerDownOutside(
  document: Document | undefined,
  isCurrent: () => boolean,
  onPointerDownOutside?: (event: PointerEvent) => void
) {
  const handlePointerDownOutside = useEvent(onPointerDownOutside)
  const isPointerInsideReactTreeRef = React.useRef(false)
  const handleClickRef = React.useRef<(event: MouseEvent) => void>(() => {})

  useIsomorphicLayoutEffect(() => {
    const window = document?.defaultView
    if (!document || !window) return
    // A pointerdown that mounts the layer has already reached window capture.
    // Only handle events whose dispatch began while this layer was mounted.
    const observedInCapture = new WeakSet<PointerEvent>()
    const cancelPendingClick = () =>
      document.removeEventListener('click', handleClickRef.current)
    const capturePointerDown = (event: PointerEvent) => {
      cancelPendingClick()
      isPointerInsideReactTreeRef.current = false
      if (isCurrent()) observedInCapture.add(event)
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (
        observedInCapture.delete(event) &&
        event.target &&
        !isPointerInsideReactTreeRef.current
      ) {
        function handlePointerDownOutsideEvent() {
          if (handlePointerDownOutside) {
            ReactDOM.flushSync(() => handlePointerDownOutside(event))
          }
        }

        /**
         * On touch devices, we need to wait for a click event because browsers implement
         * a ~350ms delay between the time the user stops touching the display and when the
         * browser executres events. We need to ensure we don't reactivate pointer-events within
         * this timeframe otherwise the browser may execute events that should have been prevented.
         *
         * Additionally, this also lets us deal automatically with cancellations when a click event
         * isn't raised because the page was considered scrolled/drag-scrolled, long-pressed, etc.
         *
         * This is why we also continuously remove the previous listener, because we cannot be
         * certain that it was raised, and therefore cleaned-up.
         */
        if (event.pointerType === 'touch') {
          handleClickRef.current = (click: MouseEvent) => {
            if (click.target === event.target) handlePointerDownOutsideEvent()
          }
          document.addEventListener('click', handleClickRef.current, { once: true })
        } else {
          handlePointerDownOutsideEvent()
        }
      }
      isPointerInsideReactTreeRef.current = false
    }
    window.addEventListener('pointerdown', capturePointerDown, true)
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('pointercancel', cancelPendingClick, true)
    document.addEventListener('contextmenu', cancelPendingClick, true)
    return () => {
      window.removeEventListener('pointerdown', capturePointerDown, true)
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('pointercancel', cancelPendingClick, true)
      document.removeEventListener('contextmenu', cancelPendingClick, true)
      cancelPendingClick()
    }
  }, [document, handlePointerDownOutside, isCurrent])

  return {
    // ensures we check React component tree (not just DOM tree)
    onPointerDownCapture: () => {
      isPointerInsideReactTreeRef.current = true
    },
  }
}

/**
 * Listens for when focus happens outside a react subtree.
 * Returns props to pass to the root (node) of the subtree we want to check.
 */
function useFocusOutside(
  document: Document | undefined,
  onFocusOutside?: (event: FocusEvent) => void
) {
  const handleFocusOutside = useEvent(onFocusOutside)
  const isFocusInsideReactTreeRef = React.useRef(false)

  React.useEffect(() => {
    if (!document) return
    const handleFocus = (event: FocusEvent) => {
      if (event.target && !isFocusInsideReactTreeRef.current) {
        handleFocusOutside?.(event)
      }
    }
    document.addEventListener('focusin', handleFocus)
    return () => document.removeEventListener('focusin', handleFocus)
  }, [document, handleFocusOutside])

  return {
    onFocusCapture: () => {
      isFocusInsideReactTreeRef.current = true
    },
    onBlurCapture: () => {
      isFocusInsideReactTreeRef.current = false
    },
  }
}

function dispatchUpdate(document: Document) {
  const event = new CustomEvent(CONTEXT_UPDATE)
  document.dispatchEvent(event)
}

export { Dismissable, DismissableBranch }

export type {
  DismissableDismissDetails,
  DismissableProps,
  FocusOutsideDetails,
  InteractOutsideDetails,
  PointerDownOutsideDetails,
} from './DismissableProps'
