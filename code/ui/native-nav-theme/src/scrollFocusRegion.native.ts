import { getNativeCapabilities } from '@thestralui/web'
import { controlHost } from '@thestralui/native'
import { createElement, type ComponentProps } from 'react'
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

const android = getNativeCapabilities().platform === 'android'

export const ScrollFocusRegion: typeof View = android
  ? (function ScrollFocusRegion(props: ComponentProps<typeof View>) {
      const Region = controlHost<ComponentProps<typeof View>>('ScrollFocusRegion')
      return Region ? createElement(Region, props) : null
    } as typeof View)
  : View
export const SectionReaderGroup: ComponentType<SectionReaderProps> | undefined = android
  ? function SectionReaderGroup(props) {
      const Region = controlHost<SectionReaderProps>('ReaderRevealGroup')
      return Region ? createElement(Region, props) : null
    }
  : undefined
