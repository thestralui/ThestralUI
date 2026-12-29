import { controlHost } from '../../../styling/ports/native-controls'
import type { ComponentProps } from 'react'
import type { ComponentType } from 'react'
import { PixelRatio } from '../../../styling/ports/native-host'
import { Platform, View } from './navigation-primitives'
import type { SectionReaderProps } from './scroll-focus-region'

import { scrollFocus } from '../../../runtime/ports/scroll-focus'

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
