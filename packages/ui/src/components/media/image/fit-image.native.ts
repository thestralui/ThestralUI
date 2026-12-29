import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { isAndroid } from '../../../runtime/environment'
import { androidMediaSize } from '../../../styling/androidMediaSize'
import {
  findNodeHandle,
  Image,
  type ImageLoadEvent,
} from '../../../styling/ports/native-host'
import { View } from '../../../styling/View'

import { fitNativeImage, createIntrinsicImage } from '../../../runtime/ports/image'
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
