import { isAndroid } from '@thestralui/constants'
import { Image, PixelRatio } from 'react-native'

// React Native does not parse browser width descriptors. In particular, never
// let an unrecognized source set override a usable src/source fallback.
export function resolveSourceSet(component: unknown, props: Record<string, any>) {
  if (component !== Image) return
  const { srcSet, style } = props
  delete props.srcSet
  const { width, height } = style
  const sources: { uri: string; scale: number; width: number; height: number }[] = []
  const widths: { uri: string; pixels: number }[] = []
  // URLs may contain commas. Only a trailing comma or the end of a
  // whitespace-separated descriptor terminates a candidate.
  for (const [, uri, descriptor, unit] of (srcSet as string).matchAll(
    /(?:^|,)\s*(\S*[^,\s])(?:\s+([\d.]+)([xw]))?\s*(?=,|$)/g
  )) {
    const value = Number(descriptor ?? 1)
    if (!Number.isFinite(value) || value <= 0) continue
    if (unit === 'w') {
      if (Number.isInteger(value)) widths.push({ uri, pixels: value })
    } else {
      sources.push({ uri, scale: value, width, height })
    }
  }

  if (widths.length) {
    const pixels = typeof width === 'number' ? width * PixelRatio.get() : Infinity
    widths.sort((a, b) => a.pixels - b.pixels)
    const best = widths.find((item) => item.pixels >= pixels) ?? widths[widths.length - 1]
    props.source = { uri: best.uri }
  } else if (sources.length) {
    // Android reads dimensions from *every* descriptor in a multi-source array.
    if (isAndroid && typeof width === 'number' && typeof height === 'number') {
      props.source = sources
    } else {
      sources.sort((a, b) => a.scale - b.scale)
      const density = PixelRatio.get()
      const best =
        sources.find((item) => item.scale >= density) ?? sources[sources.length - 1]
      props.source = { uri: best.uri, scale: best.scale }
    }
  }
}
