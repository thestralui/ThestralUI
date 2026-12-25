import { isAndroid } from '@thestralui/constants'
import type { ComponentPropsWithRef } from 'react'
import { Image as RNImage, PixelRatio, StyleSheet } from 'react-native'
import { createImage } from './createImage'
import type { ImageType } from './types'

// Android's multi-source loader requires numeric dimensions on every source.
// React Native builds those descriptors from props, not the layout style.
function AndroidImage({ srcSet, ...props }: ComponentPropsWithRef<typeof RNImage>) {
  if (!srcSet) return <RNImage {...props} />
  const { width, height } = StyleSheet.flatten(props.style) ?? {}
  if (
    typeof width === 'number' &&
    typeof height === 'number' &&
    !srcSet.includes('data:')
  ) {
    return <RNImage {...props} srcSet={srcSet} width={width} height={height} />
  }

  // Relative frames (including Avatar) have no dimensions until layout. Choose
  // the nearest adequate density without splitting a data URI at its comma.
  const density = PixelRatio.get()
  let selected: string | undefined
  let scale = 0
  for (const [, uri, descriptor] of srcSet.matchAll(
    /(?:^|,)\s*(data:[^\s]+|[^,\s]+)(?:\s+([\d.]+)x)?\s*(?=,|$)/g
  )) {
    const next = Number(descriptor ?? 1)
    if (
      next > 0 &&
      (!selected || (scale < density ? next > scale : next >= density && next < scale))
    ) {
      selected = uri
      scale = next
    }
  }
  return <RNImage {...props} src={selected} />
}

const Host = isAndroid
  ? Object.assign(AndroidImage, {
      getSize: RNImage.getSize,
      getSizeWithHeaders: RNImage.getSizeWithHeaders,
      prefetch: RNImage.prefetch,
      prefetchWithMetadata: RNImage.prefetchWithMetadata,
      ...('abortPrefetch' in RNImage && { abortPrefetch: RNImage.abortPrefetch }),
      queryCache: RNImage.queryCache,
    })
  : RNImage

export const Image: ImageType = createImage({ Component: Host })
