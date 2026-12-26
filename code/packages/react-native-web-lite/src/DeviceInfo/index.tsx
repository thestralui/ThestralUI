/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */

import { canUseDOM } from '@thestralui/react-native-web-internals'

import type { DisplayMetrics } from '../Dimensions/index'
import { Dimensions } from '../Dimensions/index'

export const DeviceInfo = {
  Dimensions: {
    get windowPhysicalPixels(): DisplayMetrics {
      const { width, height, fontScale, scale } = Dimensions.get('window')
      return {
        width: width * scale,
        height: height * scale,
        scale,
        fontScale,
      }
    },
    get screenPhysicalPixels(): DisplayMetrics {
      const { width, height, fontScale, scale } = Dimensions.get('screen')
      return {
        width: width * scale,
        height: height * scale,
        scale,
        fontScale,
      }
    },
  },

  get locale(): string | void {
    if (canUseDOM) {
      if (navigator.languages) {
        return navigator.languages[0]
      } else {
        return navigator.language
      }
    }
  },

  get totalMemory(): number | void {
    if (
      canUseDOM &&
      'deviceMemory' in navigator &&
      typeof navigator.deviceMemory === 'number'
    ) {
      return navigator.deviceMemory
    }
  },

  get userAgent(): string {
    return canUseDOM ? navigator.userAgent : ''
  },
}
