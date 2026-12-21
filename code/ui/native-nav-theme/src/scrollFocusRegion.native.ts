import type { ComponentType } from 'react'
import { PixelRatio } from 'react-native'
import { Platform, View } from './navigationPrimitives'
import type { SectionReaderProps } from './scrollFocusRegion'

// Fabric subtracts rounded screen edges to report a height. Moving an
// unchanged row can change its last few float bits. Keep all dimensions
// involved in an Android media reveal on the same physical pixel grid.
export function mediaLayoutHeight(height: number) {
  return Platform.OS === 'android' ? PixelRatio.roundToNearestPixel(height) : height
}

function getRegion<T>(capability: string, name: string): T | undefined {
  if (
    Platform.OS === 'android' &&
    (globalThis as any).expo?.modules?.ThestralMaterial?.[capability]
  ) {
    try {
      return require('expo-modules-core').requireNativeViewManager(
        'ThestralMaterial',
        name
      )
    } catch {
      // Keep the regular viewport when the native module is unavailable.
    }
  }
}

export const ScrollFocusRegion: typeof View =
  getRegion<typeof View>('focusRegionAvailable', 'MaterialFocusRegion') ?? View
export const SectionReaderGroup = getRegion<ComponentType<SectionReaderProps>>(
  'readerGroupAvailable',
  'MaterialReaderGroup'
)
