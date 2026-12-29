import { getNativeCapabilities, isAndroid } from '@thestralui/constants'
import { androidMediaSize } from '@thestralui/web/internal-runtime'
import { findNodeHandle, Image, type ImageLoadEvent } from 'react-native'
import { View } from '@thestralui/web'

import { fitNativeImage, createIntrinsicImage } from './nativeImage'
// Keep custom image hosts in charge of their own sizing and loader events.
export function fitImage(component: unknown, props: Record<string, any>) {
  if (!isAndroid || !isNativeImage(component)) return

  fitNativeImage<ImageLoadEvent>(
    props,
    androidMediaSize,
    () => getNativeCapabilities().modules.ThestralComponents,
    (node) => findNodeHandle(node)
  )
}

export function isNativeImage(component: unknown) {
  return component === Image
}

export const IntrinsicImage = createIntrinsicImage(View)
