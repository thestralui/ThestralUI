import {
  createRefComponent,
  createChangeEventDetails,
  useEvent,
  useComposedRefs,
  useMessages,
  getNativeCapabilities,
} from '@thestralui/core'
import { nativeControlView } from '@thestralui/native'
import React from 'react'
import * as ReactNative from 'react-native'

import type { DismissableBranchProps, DismissableProps } from './DismissableProps'

const LayerScope = nativeControlView('CommandScope')

// DOM layer inspection and custom event dispatch have no native equivalents.
export function dispatchDiscreteCustomEvent<E extends CustomEvent>(
  _target: E['target'],
  _event: E
) {}

export function debugDismissableLayers(): HTMLElement[] {
  return []
}

export function getDismissableLayerCount(): number {
  return 0
}

export function useHasDismissableLayers(): boolean {
  return false
}

export function useIsInsideDismissable(
  _ref: React.RefObject<HTMLElement | null>
): boolean {
  return false
}

export function useDismissableLayersAbove(
  _ref: React.RefObject<HTMLElement | null>
): number {
  return 0
}

export const Dismissable = createRefComponent((props: DismissableProps, forwardedRef) => {
  const messages = useMessages()
  const escape = useEvent(() => {
    const details = createChangeEventDetails<'escape-key', React.KeyboardEvent>(
      'escape-key'
    )
    props.onEscapeKeyDown?.(details)
    if (!details.isCanceled) props.onDismiss?.(details)
  })
  const active = !props.forceUnmount && !!(props.onDismiss || props.onEscapeKeyDown)
  React.useEffect(() => {
    // Modal windows deliver Back through onRequestClose. Some embedded
    // renderers provide that path without a global activity BackHandler.
    if (
      !active ||
      getNativeCapabilities().platform !== 'android' ||
      !('BackHandler' in ReactNative)
    )
      return
    const subscription = ReactNative.BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        escape()
        return true
      }
    )
    return () => subscription.remove()
  }, [active, escape])
  const content = useLayerChild(props.children, forwardedRef, active ? escape : undefined)
  return (
    <LayerScope
      layer="inline"
      title={messages['dialog.close']}
      onEscape={active ? escape : undefined}
    >
      {content}
    </LayerScope>
  )
})

function useLayerChild(
  children: React.ReactNode,
  forwardedRef: React.Ref<unknown> | undefined,
  escape?: () => void
) {
  const child =
    React.isValidElement<{
      ref?: React.Ref<unknown>
      onAccessibilityEscape?: () => void
    }>(children) && children.type !== React.Fragment
      ? children
      : null
  const ref = useComposedRefs(child?.props.ref, forwardedRef)
  if (!child || (!forwardedRef && !escape)) return children
  return React.cloneElement(child, {
    ...(forwardedRef && { ref }),
    ...(escape && { onAccessibilityEscape: child.props.onAccessibilityEscape ?? escape }),
  })
}

export const DismissableBranch = createRefComponent(
  (props: DismissableBranchProps, ref) => useLayerChild(props.children, ref)
)
