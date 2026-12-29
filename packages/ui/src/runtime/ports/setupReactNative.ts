import { isAndroid } from '../environment'
import type { StaticConfig } from '../../styling/types/types'

export function getReactNativeConfig(Component: any) {
  if (process.env.THESTRALUI_TARGET !== 'native' || !Component) return

  if (Component.propTypes?.onTextInput || Component.propTypes?.onChangeText) {
    return RNConfigs.TextInput
  }
  if (Component.getSizeWithHeaders) {
    return RNConfigs.Image
  }
  if (Component.propTypes?.textBreakStrategy) {
    return RNConfigs.Text
  }

  // can assume every other non-thestralui component is native on native
  return RNConfigs.default
}

const RNConfigs = {
  Image: {
    isReactNative: true,
    // Android resolves an asset's intrinsic dimensions ahead of top-level
    // width and height. Layout styles override the metadata on every render.
    inlineProps: new Set(isAndroid ? ['src'] : ['src', 'width', 'height']),
  },
  Text: {
    isReactNative: true,
    isText: true,
  },
  TextInput: {
    isReactNative: true,
    isInput: true,
    isText: true,
  },
  default: {
    isReactNative: true,
  },
} satisfies Record<string, Partial<StaticConfig>>
