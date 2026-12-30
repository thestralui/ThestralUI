import { createElement, type ComponentProps } from 'react'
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

export function NativeImage(props: ComponentProps<typeof Image>) {
  return createElement(Image, props)
}

export function imageHost(component: React.ComponentType<any>) {
  return component === NativeImage ? Image : component
}

export function isNativeImage(component: unknown) {
  return component === NativeImage || component === Image
}

let intrinsic: ReturnType<typeof createIntrinsicImage> | undefined
export function IntrinsicImage(props: Record<string, unknown>) {
  intrinsic ??= createIntrinsicImage(View)
  return intrinsic(props)
}
