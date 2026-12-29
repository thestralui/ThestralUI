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
import {
  activeLayers,
  consumeEscapeRelease,
  disableOutside,
  dispatchDiscrete,
  getDismissableLayerCount,
  isBranch,
  isTopLayer,
  layersAbove,
  makeInert,
  observeFocusOutside,
  observeLayers,
  observePointerLayer,
  observePointerOutside,
  pointerLayer,
  registerBranch,
  registerLayer,
  subscribeToLayerChanges,
} from './dismissableHost'
import { useEscapeKeydown } from '@thestralui/use-escape-keydown'
import { useEvent } from '@thestralui/use-event'
import * as React from 'react'
import * as ReactDOM from 'react-dom'

import type { DismissableBranchProps, DismissableProps } from './DismissableProps'

export function dispatchDiscreteCustomEvent<E extends CustomEvent>(
  target: E['target'],
  event: E
) {
  dispatchDiscrete(ReactDOM.flushSync, target, event)
}

/* -------------------------------------------------------------------------------------------------
 * Dismissable
 * -----------------------------------------------------------------------------------------------*/

const DISMISSABLE_LAYER_NAME = 'Dismissable'

export { getDismissableLayerCount }

/**
 * debug helper - logs what elements are registered as dismissable layers
 */
export function debugDismissableLayers(): HTMLElement[] {
  const layers = activeLayers()
  if (process.env.NODE_ENV !== 'production') {
    console.log('[Dismissable] Active layers:', layers.length, layers)
  }
  return layers
}

/**
 * hook that returns true when any dismissable layer is active
 * re-renders when the state changes
 * includes every mounted frame, regardless of its React tree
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

export function useIsInsideDismissable(ref: React.RefObject<HTMLElement | null>) {
  return useDismissableLayersAbove(ref) > 0
}

export function useDismissableLayersAbove(ref: React.RefObject<HTMLElement | null>) {
  const [count, setCount] = React.useState(0)
  React.useEffect(() => {
    const check = () => setCount(layersAbove(ref.current))
    check()
    const doc = ref.current?.ownerDocument
    if (doc) return observeLayers(doc, check)
  }, [ref])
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
  const pointer = pointerLayer(node)
  const highest = pointer?.highest
  const enabled = pointer?.enabled ?? true

  useIsomorphicLayoutEffect(() => {
    if (node && highest && !enabled) return makeInert(node, highest)
  }, [node, highest, enabled])

  const isCurrent = useEvent(() => !!node && !forceUnmount && isTopLayer(node))
  const insidePointer = React.useRef(false)
  const insideFocus = React.useRef(false)
  const pointerDownOutside = useEvent((event: PointerEvent) => {
    if (!isCurrent() || !enabled || isBranch(event.target as HTMLElement, branchesProp))
      return
    const details = createChangeEventDetails('outside-press', event, event.target, {
      interaction: 'pointer' as const,
    })
    onPointerDownOutside?.(details)
    onInteractOutside?.(details)
    if (!details.isCanceled) onDismiss?.(details)
  })

  const focusOutside = useEvent((event: FocusEvent) => {
    if (!isCurrent() || isBranch(event.target as HTMLElement, branchesProp)) return
    const details = createChangeEventDetails('focus-out', event, event.target, {
      interaction: 'focus' as const,
    })
    onFocusOutside?.(details)
    onInteractOutside?.(details)
    if (!details.isCanceled) onDismiss?.(details)
  })

  useIsomorphicLayoutEffect(() => {
    if (doc)
      return observePointerOutside(doc, insidePointer, isCurrent, (event) => {
        ReactDOM.flushSync(() => pointerDownOutside(event))
      })
  }, [doc, isCurrent, pointerDownOutside])

  React.useEffect(() => {
    if (node) return observeFocusOutside(node, insideFocus, focusOutside)
  }, [node, focusOutside])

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
      consumeEscapeRelease(node)
      onDismiss(details)
    }
  }, doc)

  // Pointer isolation can toggle without changing the layer's creation order.
  React.useEffect(() => {
    if (!node || forceUnmount) return
    const release = registerDismissal(node.ownerDocument, opened)
    const unregister = registerLayer(node, opened)
    return () => {
      release()
      unregister()
    }
  }, [node, forceUnmount, opened])

  // Removing isolation and focusing an underlying field can happen in one commit.
  useIsomorphicLayoutEffect(() => {
    if (node && !forceUnmount && disableOutsidePointerEvents) return disableOutside(node)
  }, [node, disableOutsidePointerEvents, forceUnmount])

  useIsomorphicLayoutEffect(() => {
    if (doc) return observePointerLayer(doc, () => force({}))
  }, [doc])

  return (
    <Comp
      {...layerProps}
      ref={attachLayer}
      {...(!asChild && {
        display: 'contents',
      })}
      pointerEvents={pointer ? (enabled ? 'auto' : 'none') : undefined}
      onFocusCapture={composeEventHandlers(props.onFocusCapture, () => {
        insideFocus.current = true
      })}
      onBlurCapture={composeEventHandlers(props.onBlurCapture, () => {
        insideFocus.current = false
      })}
      onPointerDownCapture={composeEventHandlers(props.onPointerDownCapture, () => {
        insidePointer.current = true
      })}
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
    const ref = React.useRef<ThestralUIElement>(null)
    const composedRefs = useComposedRefs(forwardedRef, ref)

    React.useEffect(() => {
      const node = ref.current as HTMLElement | null
      if (node) return registerBranch(node, branchesProp)
    }, [branchesProp])

    return <View asChild="except-style" {...rest} ref={composedRefs} />
  }
)

DismissableBranch.displayName = BRANCH_NAME

/* -----------------------------------------------------------------------------------------------*/

export { Dismissable, DismissableBranch }

export type {
  DismissableDismissDetails,
  DismissableProps,
  FocusOutsideDetails,
  InteractOutsideDetails,
  PointerDownOutsideDetails,
} from './DismissableProps'
