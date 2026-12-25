import {
  createRefComponent,
  createChangeEventDetails,
  useEvent,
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

export const Dismissable = createRefComponent((props: DismissableProps, _ref) => {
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
  const child = props.children
  const content =
    active &&
    React.isValidElement<{ onAccessibilityEscape?: () => void }>(child) &&
    child.type !== React.Fragment
      ? React.cloneElement(child, {
          onAccessibilityEscape: child.props.onAccessibilityEscape ?? escape,
        })
      : child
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

export const DismissableBranch = createRefComponent(
  (props: DismissableBranchProps, _ref) => {
    return props.children as any
  }
)
