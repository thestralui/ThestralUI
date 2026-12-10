import type { ComponentType } from 'react'
import { optionalNativeView } from './optionalNativeView'

type NativeView = ComponentType<any>

export type GlassNativeModules = {
  GlassView?: NativeView
  NativeInput?: NativeView
  NativeWindowTint?: NativeView
  NativePageControl?: NativeView
  BlurTargetView?: NativeView
  NativeButton?: NativeView
  GlassContainer?: NativeView
  BlurView?: NativeView
}

// Expo registers its native modules here. Checking first keeps a JS-only install
// (no native build, older Expo Go) from rendering an unimplemented view.
const hasNative = (name: string) => !!(globalThis as any).expo?.modules?.[name]

// Metro recognizes an optional require when its nearest block is the try body.
export function loadGlassModules(): GlassNativeModules {
  const modules: GlassNativeModules = {}
  try {
    const glass = hasNative('ExpoGlassEffect') && require('expo-glass-effect')
    if (
      glass &&
      glass.isLiquidGlassAvailable() &&
      glass.isGlassEffectAPIAvailable?.() !== false
    ) {
      modules.GlassView = glass.GlassView
      modules.GlassContainer = glass.GlassContainer
    }
  } catch {
    // An unavailable Liquid Glass module falls back to blur.
  }
  const controls = (globalThis as any).expo?.modules?.ThestralGlass
  modules.NativeButton = optionalNativeView(
    controls?.glassButtonsAvailable,
    'ThestralGlass',
    'GlassButtonView'
  )
  modules.NativeInput = optionalNativeView(
    controls?.inputControlsAvailable,
    'ThestralGlass',
    'SystemInputView'
  )
  modules.NativeWindowTint = optionalNativeView(
    controls?.windowTintAvailable,
    'ThestralGlass',
    'SystemWindowTintView'
  )
  modules.NativePageControl = optionalNativeView(
    controls?.pageControlAvailable,
    'ThestralGlass',
    'PageIndicatorView'
  )
  try {
    const blur = hasNative('ExpoBlur') && require('expo-blur')
    if (blur) {
      modules.BlurView = blur.BlurView
      modules.BlurTargetView = blur.BlurTargetView
    }
  } catch {
    // An unavailable blur module falls back to the solid surface.
  }
  return modules
}
