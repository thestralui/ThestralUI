'use client'

import { useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { createStyledContext } from '../../../styling/createStyledContext'
import { type UniversalAnimatedNumber } from '../../../../../contracts/src/motion/animation-driver'
import React from 'react'

import type { SheetContextValue } from './use-sheet-provider-props'

const SheetContext = createStyledContext<SheetContextValue>({}, 'Sheet__')

export const { Provider: SheetProvider, useStyledContext: useSheetContext } = SheetContext

export const SheetOverlayLayerContext = React.createContext<React.EffectCallback | null>(
  null
)

// the UIKit system sheet does not expose the continuous position that powers
// Sheet.useAnimatedPosition. mark that implementation separately so the hook
// can explain how to opt back into the custom Sheet instead of claiming the
// caller is outside Sheet entirely.
export const SheetNativeSystemContext = /* @__PURE__ */ React.createContext<{
  open: boolean
  skipNextAnimation: boolean
} | null>(null)
export const NativeGrabberContext = /* @__PURE__ */ React.createContext<React.Dispatch<
  React.SetStateAction<number>
> | null>(null)

// The system sheet is the only host that consumes handle registration.
export const useNativeGrabber: (onlyShowContainer?: boolean) => void =
  process.env.THESTRALUI_TARGET === 'web'
    ? () => {}
    : function useGrabberRegistration(onlyShowContainer?: boolean) {
        const registerGrabber = React.useContext(NativeGrabberContext)
        useIsomorphicLayoutEffect(() => {
          if (!registerGrabber || !onlyShowContainer) return
          registerGrabber((count) => count + 1)
          return () => registerGrabber((count) => count - 1)
        }, [registerGrabber, onlyShowContainer])
      }

const useSystemSheet =
  process.env.THESTRALUI_TARGET === 'web'
    ? () => null
    : () => React.useContext(SheetNativeSystemContext)

export type SheetAnimatedPositionContextValue = {
  // the exact animated number driving the frame's translateY (px from screen
  // top). drive drag-linked effects off this via useAnimatedNumberStyle.
  value: UniversalAnimatedNumber<any>
  // height of the viewport the sheet positions against
  screenSize: number
  // measured height of the sheet frame
  frameSize: number
  // resolved px positions (translateY) matching snapPoints order
  snapOffsets: number[]
  // the top-most (fully open) position
  minY: number
}

export const SheetAnimatedPositionContext =
  React.createContext<SheetAnimatedPositionContextValue | null>(null)

/**
 * Read the sheet's live animated position. Call inside a `Sheet` to build
 * drag-linked effects (e.g. an overlay fade) on the public animation hooks:
 *
 * ```tsx
 * const { value, screenSize } = Sheet.useAnimatedPosition()
 * const style = useAnimatedNumberStyle(value, (y) => {
 *   'worklet'
 *   return { opacity: Math.max(0, 0.5 * (1 - y / screenSize)) }
 * })
 * ```
 */
export function useAnimatedPosition(): SheetAnimatedPositionContextValue {
  const context = React.useContext(SheetAnimatedPositionContext)
  const isNativeSystemSheet = useSystemSheet()
  if (!context) {
    if (process.env.THESTRALUI_TARGET !== 'web' && isNativeSystemSheet) {
      throw new Error(
        "Sheet.useAnimatedPosition() is unavailable when Sheet uses the native iOS system sheet because UIKit does not expose its continuous position. Remove the `native` prop to use ThestralUI's custom Sheet and animated position hooks."
      )
    }
    throw new Error(
      'Sheet.useAnimatedPosition() must be used inside a <Sheet>. Render the component that calls it as a child of Sheet.'
    )
  }
  return context
}
