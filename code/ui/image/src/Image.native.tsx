import { getNativeCapabilities } from '@thestralui/constants'
import { Image as RNImage } from 'react-native'
import { createImage } from './createImage'
import type { ImageType } from './types'

export const Image = createImage({
  Component: RNImage,
}) as ImageType

if (
  getNativeCapabilities().platform === 'ios' &&
  typeof Image.abortPrefetch !== 'function'
) {
  let nextRequest = 0
  const download = () => getNativeCapabilities().modules.ThestralBehaviours
  Image.prefetch = (url, onRequestId) => {
    if (!onRequestId) return RNImage.prefetch(url)
    const bridge = download()
    if (!bridge?.prefetchImage || !bridge.abortImagePrefetch) {
      return Promise.reject(
        new Error('Rebuild the iOS app to enable image cancellation.')
      )
    }
    const id = ++nextRequest
    // Queue the start first so even an abort inside the callback reaches it.
    const result = bridge.prefetchImage(url, id)
    onRequestId(id)
    return result
  }
  Image.abortPrefetch = (id) => {
    void download()?.abortImagePrefetch?.(id)
  }
}
