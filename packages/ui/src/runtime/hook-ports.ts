import type { ComponentRef } from 'react'
import type { Layout } from '@thestralui/contracts/rendering/layout'
import type { ReactNode } from 'react'
// Conditional package entries supply the implementations until setup owns them.
import type { Preferences } from '@thestralui/contracts/environment/preferences'
import type { Viewport } from '@thestralui/contracts/environment/viewport'
import type { KeyboardMetrics } from '@thestralui/contracts/environment/insets'

export let useDefaultDirection: (
  enabled: boolean
) => ReturnType<Preferences['getDirection']>

export let getWindowSize: Viewport['getWindowSize']

export let subscribe: Viewport['subscribe']

export let useKeyboardFrame: (beforeAnimation?: boolean) => KeyboardMetrics | undefined

export let keyboardVisibility:
  | {
      useKeyboardVisible?: never
      observeViewportHeight(report: (occluded: number) => void): void | (() => void)
    }
  | { useKeyboardVisible(): boolean; observeViewportHeight?: never } = {
  observeViewportHeight() {},
}

export let readClock: () => { now(): number } | undefined = () => undefined

export let LayoutMeasurementController: (props: {
  disable: boolean
  children: ReactNode
}) => ReactNode

export let registerLayoutNode: Layout<ComponentRef<'span'>>['registerLayoutNode']

export function bindRuntimeHookPortsCommon(host: {
  useDefaultDirection: typeof useDefaultDirection
  readClock: typeof readClock
  LayoutMeasurementController: typeof LayoutMeasurementController
  registerLayoutNode: typeof registerLayoutNode
}) {
  ;({ useDefaultDirection, readClock, LayoutMeasurementController, registerLayoutNode } =
    host)
}

export function bindRuntimeHookPortsPlatform(host: {
  getWindowSize: typeof getWindowSize
  subscribe: typeof subscribe
  useKeyboardFrame: typeof useKeyboardFrame
  keyboardVisibility: typeof keyboardVisibility
}) {
  ;({ getWindowSize, subscribe, useKeyboardFrame, keyboardVisibility } = host)
}
