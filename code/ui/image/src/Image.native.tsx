import { isAndroid } from '@thestralui/constants'
import { Image as RNImage } from 'react-native'
import { createImage } from './createImage'
import type { ImageType } from './types'

export const Image = createImage({
  Component: RNImage,
}) as ImageType

if (!isAndroid) {
  Image.abortPrefetch = () => {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[ThestralUI] Image.abortPrefetch is only supported on Android.')
    }
  }
}
