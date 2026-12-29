import { getNativeCapabilities } from '@thestralui/constants'
import { Image as RNImage } from 'react-native'
import { createImage } from './createImage'
import type { ImageType } from './types'

import { bindImageRequests } from './nativeRequests'

export const Image = bindImageRequests(
  createImage({
    Component: RNImage,
  }) as ImageType,
  RNImage,
  () => getNativeCapabilities().modules.ThestralBehaviours
)
