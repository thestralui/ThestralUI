import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { createElement, type ComponentType } from 'react'
import { StyleSheet } from '../../../styling/ports/native-host'
import { optionalNativeView } from '../../../runtime/ports/optional-view'
import { loadBlur } from '../../../runtime/ports/blur.native'

type Effects = {
  BlurView?: ComponentType<any>
  BlurTargetView?: ComponentType<any>
}

let effects: Effects | undefined

export function loadStyleEffects(): Effects {
  if (effects) return effects
  const { platform, modules } = getNativeCapabilities()
  if (!modules.ExpoBlur) return (effects = {})
  try {
    const expo: Effects | undefined = loadBlur()
    if (!expo) return (effects = {})
    const Blur = expo.BlurView
    const Frame = optionalNativeView(
      platform === 'android' && modules.ThestralMaterialControls?.tintedBlur,
      'ThestralMaterialControls',
      'MaterialBlurView'
    )
    if (!Frame || !Blur) return (effects = expo)
    // Expo samples the sibling target. The native frame paints its tint immediately
    // after the effect, before any interactive React children, including on reuse.
    return (effects = {
      BlurTargetView: expo.BlurTargetView,
      BlurView({ intensity, blurMethod, blurTarget, tint, children, ...props }) {
        return createElement(
          Frame,
          props,
          createElement(Blur, {
            intensity,
            blurMethod,
            blurTarget,
            tint,
            pointerEvents: 'none',
            collapsable: false,
            style: StyleSheet.absoluteFill,
          }),
          children
        )
      },
    })
  } catch {
    return (effects = {})
  }
}
