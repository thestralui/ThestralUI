import type { ComponentType } from 'react'

// Metro recognizes the optional Expo package when its require is directly in a try body.
export function optionalNativeView<Props = any>(
  available: unknown,
  ...names: [module: string, view?: string]
): ComponentType<Props> | undefined {
  if (!available) return
  try {
    return require('expo-modules-core').requireNativeViewManager(...names)
  } catch {
    return undefined
  }
}
