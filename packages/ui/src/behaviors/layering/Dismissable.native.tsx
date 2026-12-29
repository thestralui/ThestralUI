import { createRefComponent, useComposedRefs } from '../../runtime/refs'
import { createChangeEventDetails } from '../../styling/eventDetails'
import { useEvent } from '../../runtime/event'
import { useMessages } from '../messages/MessageProvider'
import { getNativeCapabilities } from '../../runtime/ports/control-mode'
import { nativeControlView } from '../../styling/ports/native-controls'
import { subscribeBack } from '../../runtime/overlay/dismissal'
import React from 'react'
import type { DismissableBranchProps, DismissableProps } from './DismissableProps'
import { useDismissal, useLayerChild } from './useDismissal'

const LayerScope = nativeControlView('CommandScope')

function createEscape() {
  return createChangeEventDetails<'escape-key', React.KeyboardEvent>('escape-key')
}

function observeBack(escape: () => void) {
  if (getNativeCapabilities().platform === 'android') {
    return subscribeBack(() => {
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

export function debugDismissableLayers(): React.ComponentRef<'article'>[] {
  return []
}

export function getDismissableLayerCount(): number {
  return 0
}

export function useHasDismissableLayers(): boolean {
  return false
}

export function useIsInsideDismissable(
  _ref: React.RefObject<React.ComponentRef<'article'> | null>
): boolean {
  return false
}

export function useDismissableLayersAbove(
  _ref: React.RefObject<React.ComponentRef<'article'> | null>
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
