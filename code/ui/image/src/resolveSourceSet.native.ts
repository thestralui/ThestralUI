import { isAndroid } from '@thestralui/constants'
import { Image, PixelRatio } from 'react-native'

import { resolveNativeSourceSet } from './nativeSources'

export function resolveSourceSet(component: unknown, props: Record<string, any>) {
  if (component === Image)
    resolveNativeSourceSet(props, isAndroid, () => PixelRatio.get())
}
