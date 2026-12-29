import { isAndroid } from '../../../runtime/environment'
import { Image, PixelRatio } from '../../../styling/ports/native-host'

import { resolveNativeSourceSet } from '../../../runtime/ports/image-sources'

export function resolveSourceSet(component: unknown, props: Record<string, any>) {
  if (component === Image)
    resolveNativeSourceSet(props, isAndroid, () => PixelRatio.get())
}
