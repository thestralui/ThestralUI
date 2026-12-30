import { isAndroid } from '../../../runtime/environment'
import { isNativeImage } from './fit-image.native'
import { PixelRatio } from '../../../styling/ports/native-host'

import { resolveNativeSourceSet } from '../../../runtime/ports/image-sources'

export function resolveSourceSet(component: unknown, props: Record<string, any>) {
  if (isNativeImage(component))
    resolveNativeSourceSet(props, isAndroid, () => PixelRatio.get())
}
