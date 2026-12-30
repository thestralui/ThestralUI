import { NativeImage } from './fit-image.native'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import * as Host from '../../../styling/ports/native-host'
import { createImage } from './create-image'
import type { ImageType } from './image.types'

import { bindImageRequests } from '../../../runtime/ports/device-image-requests'

// Preserve the descriptor during config evaluation. Only rendering and static
// image operations need the app's native image loader.
function bindRequests() {
  const { Image } = Host
  const requests: Parameters<typeof bindImageRequests>[0] = {
    prefetch: (...args) => Reflect.apply(Image.prefetch, Image, args),
    abortPrefetch:
      'abortPrefetch' in Image ? Image.abortPrefetch?.bind(Image) : undefined,
  }
  return bindImageRequests(
    requests,
    Image,
    () => getNativeCapabilities().modules.ThestralBehaviours
  )
}

let loader: ReturnType<typeof bindRequests> | undefined
const requests = () => (loader ??= bindRequests())

function defaultImage() {
  return Object.assign(createImage({ Component: NativeImage }), {
    getSize: (...args: unknown[]) => Reflect.apply(Host.Image.getSize, Host.Image, args),
    getSizeWithHeaders: (...args: unknown[]) =>
      Reflect.apply(Host.Image.getSizeWithHeaders, Host.Image, args),
    prefetch: (...args: Parameters<ImageType['prefetch']>) =>
      requests().prefetch(...args),
    prefetchWithMetadata: (...args: unknown[]) =>
      Reflect.apply(Host.Image.prefetchWithMetadata, Host.Image, args),
    abortPrefetch: (id: number) => requests().abortPrefetch?.(id),
    queryCache: (...args: unknown[]) =>
      Reflect.apply(Host.Image.queryCache, Host.Image, args),
  }) as unknown as ImageType
}

export const Image = defaultImage()
