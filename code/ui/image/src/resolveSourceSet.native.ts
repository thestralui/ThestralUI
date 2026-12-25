import { isAndroid } from '@thestralui/constants'
import { Image, PixelRatio } from 'react-native'

// The multi-source Android loader reads dimensions from each descriptor,
// whereas the styled image owns width and height in its layout style.
export function resolveSourceSet(component: unknown, props: Record<string, any>) {
  if (!isAndroid || component !== Image) return
  const { srcSet, style } = props
  const { width, height } = style
  const sources: { uri: string; scale: number; width: number; height: number }[] = []
  // A data URI contains a comma before its payload.
  for (const [, uri, descriptor] of (srcSet as string).matchAll(
    /(?:^|,)\s*(data:[^\s]+|[^,\s]+)(?:\s+([\d.]+)x)?\s*(?=,|$)/g
  )) {
    const scale = Number(descriptor ?? 1)
    if (scale > 0) sources.push({ uri, scale, width, height })
  }
  if (!sources.length) return
  delete props.srcSet
  if (typeof width === 'number' && typeof height === 'number') {
    props.source = sources
  } else {
    // A relative frame (Avatar) has no dimensions before layout. Resolve the
    // nearest adequate density so the loader only receives one source.
    sources.sort((a, b) => a.scale - b.scale)
    const density = PixelRatio.get()
    const best =
      sources.find((item) => item.scale >= density) ?? sources[sources.length - 1]
    props.source = { uri: best.uri, scale: best.scale }
  }
}
