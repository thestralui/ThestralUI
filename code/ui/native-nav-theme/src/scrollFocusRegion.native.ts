import { controlHost } from '@thestralui/native'
import type { ComponentProps } from 'react'
import type { ComponentType } from 'react'
import { PixelRatio } from 'react-native'
import { Platform, View } from './navigationPrimitives'
import type { SectionReaderProps } from './scrollFocusRegion'

import { scrollFocus } from './scrollFocus'

const regions = scrollFocus<ComponentProps<typeof View>, SectionReaderProps>(
  Platform.OS === 'android',
  View,
  controlHost,
  (height) => PixelRatio.roundToNearestPixel(height)
)
export const mediaLayoutHeight = regions.mediaLayoutHeight
export const ScrollFocusRegion = regions.ScrollFocusRegion as typeof View
export const SectionReaderGroup: ComponentType<SectionReaderProps> | undefined =
  regions.SectionReaderGroup
