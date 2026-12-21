import { processColor, type ColorValue } from 'react-native'

export function navigationLabelColor(color: ColorValue | null, fallback: string) {
  return color ?? fallback
}

// Android's editor paints adjacent glyphs separately. Flatten the hint against
// its current field once so that Arabic joins cannot accumulate extra alpha.
export function navigationHintColor(ink: string, surface: string) {
  const front = processColor(ink)
  const back = processColor(surface)
  if (typeof front !== 'number' || typeof back !== 'number' || back >>> 24 !== 255)
    return ink
  const alpha = (front >>> 24) / 255
  const channel = (shift: number) =>
    Math.round(((front >>> shift) & 255) * alpha + ((back >>> shift) & 255) * (1 - alpha))
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`
}
