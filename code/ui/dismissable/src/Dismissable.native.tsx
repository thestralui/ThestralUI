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
import { subscribeBack } from './nativeDismissal'

import type { DismissableBranchProps, DismissableProps } from './DismissableProps'

import { useDismissal, useLayerChild } from './useDismissal'

const LayerScope = nativeControlView('CommandScope')

function createEscape() {
  return createChangeEventDetails<'escape-key', React.KeyboardEvent>('escape-key')
}

function observeBack(escape: () => void) {
  if (getNativeCapabilities().platform === 'android') {
    return subscribeBack(ReactNative, () => {
      escape()
      return true
    })
  }
}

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
  const escape = useDismissal(props, useEvent, createEscape, observeBack)
  const content = useLayerChild(useComposedRefs, props.children, forwardedRef, escape)
  return (
    <LayerScope layer="inline" title={messages['dialog.close']} onEscape={escape}>
      {content}
    </LayerScope>
  )
})

export const DismissableBranch = createRefComponent(
  (props: DismissableBranchProps, ref) =>
    useLayerChild(useComposedRefs, props.children, ref)
)
