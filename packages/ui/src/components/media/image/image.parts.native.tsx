import { NativeImage } from './fit-image.native'
import { nativeHosts } from '../../../runtime/ports/control-labels'
import * as Host from '../../../styling/ports/native-host'
import { createImage } from './create-image'
import type { ImageType } from './image.types'

function defaultImage() {
  return Object.assign(createImage({ Component: NativeImage }), {
    getSize: (...args: unknown[]) => Reflect.apply(Host.Image.getSize, Host.Image, args),
    getSizeWithHeaders: (...args: unknown[]) =>
      Reflect.apply(Host.Image.getSizeWithHeaders, Host.Image, args),
    prefetch: (...args: Parameters<ImageType['prefetch']>) =>
      nativeHosts().fallback.images.prefetch(...args),
    prefetchWithMetadata: (...args: unknown[]) =>
      Reflect.apply(Host.Image.prefetchWithMetadata, Host.Image, args),
    abortPrefetch: (id: number) => nativeHosts().fallback.images.abortPrefetch?.(id),
    queryCache: (...args: unknown[]) =>
      Reflect.apply(Host.Image.queryCache, Host.Image, args),
  }) as unknown as ImageType
}

export const Image = defaultImage()
