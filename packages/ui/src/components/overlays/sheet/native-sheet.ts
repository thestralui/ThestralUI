import type { Ref } from 'react'
import type { ViewInstance as View } from '../../../styling/types/native'
import type { ComponentType } from 'react'
import type { NativeSheetRenderer, SheetNativePlatforms, SheetProps } from './sheet.types'

// registration is native-only; web always uses ThestralUI's own sheet.
export function getNativeSheet(
  _platform: SheetNativePlatforms,
  _props?: SheetProps
): ComponentType<SheetProps & { ref?: Ref<View> }> | null {
  return null
}

export function setupNativeSheet(
  _platform: SheetNativePlatforms,
  _Renderer: NativeSheetRenderer
) {}

/** Whether the native sheet publishes its label as an Android pane title. */
export function hasNativeSheetPaneTitle(_props?: SheetProps): boolean {
  return false
}
