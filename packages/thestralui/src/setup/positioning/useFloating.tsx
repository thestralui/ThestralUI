'use client'

import React from 'react'

import * as Floating from '@thestralui/floating-ui/Floating'
import { rounded } from '@thestralui/floating-ui/rounded'
import type { PopupTriggerMap } from '@thestralui/ui/runtime/overlay/PopupTriggerMap'
import type { FloatingInteractionContext } from './interactions/types'

export type UseFloatingFn = typeof Floating.useFloating

type InferFloatingProps = UseFloatingFn extends (props: infer Props) => any
  ? Props
  : never

export type UseFloatingProps = InferFloatingProps & {
  sameScrollView?: boolean
}

export type UseFloatingReturn = Floating.UseFloatingReturn & {
  context?: FloatingInteractionContext
  getFloatingProps?: (props: { ref: any; [key: string]: any }) => any
  getReferenceProps?: (props: { ref: any; [key: string]: any }) => any
  // extended by useFloatingContext for hoverable popovers/tooltips
  open?: boolean
  onHoverReference?: (event: any) => void
  onLeaveReference?: () => void
  triggerElements?: PopupTriggerMap
}

export type UseFloatingOverrideFn = (props?: UseFloatingProps) => UseFloatingReturn

export const FloatingOverrideContext = React.createContext<UseFloatingOverrideFn | null>(
  null
)

export const useFloating = (props: UseFloatingProps): UseFloatingReturn => {
  'use no memo'

  const context = React.useContext(FloatingOverrideContext)
  return (context || Floating.useFloating)?.({
    ...props,
    middleware: [...(props.middleware ?? []), rounded],
  })
}
