import { normalizeCSSColor, rgba } from './normalize'

const unit = (n: number) => Math.min(1, Math.max(0, n))

// The v5 palette is serialized with whole percentages and up to three alpha digits.
export function hsla(h: number, s: number, l: number, a: number) {
  const percent = (n: number) => (unit(n) * 100).toFixed(0) + '%'
  return `hsla(${(h % 360).toFixed(0)}, ${percent(s)}, ${percent(l)}, ${Number(unit(a).toFixed(3))})`
}

// The stock v5 palettes use the chroma form of HSL. Calculate the RGB
// channels in this order so values exactly between two bytes round identically.
function paletteRGB(color: string) {
  const hsl =
    /^hsla?\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%(?:\s*,\s*([\d.]+))?\s*\)$/.exec(
      color
    )
  if (hsl) {
    const h = (((Number(hsl[1]) % 360) + 360) % 360) / 60
    const saturation = Number(hsl[2]) / 100
    const lightness = Number(hsl[3]) / 100
    if (saturation > 1 || lightness > 1) throw new Error('Invalid color ' + color)
    const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation
    const middle = chroma * (1 - Math.abs((h % 2) - 1))
    const floor = lightness - chroma / 2
    const channels = [chroma, middle, 0]
    const permutation = ['012', '102', '201', '210', '120', '021'][Math.floor(h)]
    const channel = (i: number) =>
      Math.round((channels[Number(permutation[i])] + floor) * 255)
    return { r: channel(0), g: channel(1), b: channel(2), a: Number(hsl[4] ?? 1) }
  }
  const packed = normalizeCSSColor(color)
  if (packed === null) throw new Error('Invalid color ' + color)
  return rgba(packed)
}

export function parseToHsla(input: string): [number, number, number, number] {
  const color = input.trim().toLowerCase()
  const channels = paletteRGB(color)
  // CSS function arguments can specify a more precise alpha than eight bits.
  const opacity = /^rgba\(.*[,/]\s*([.\d]+)\s*\)$/.exec(color)
  const alpha = opacity ? unit(Number(opacity[1])) : channels.a
  const r = channels.r / 255
  const g = channels.g / 255
  const b = channels.b / 255
  const high = Math.max(r, g, b)
  const low = Math.min(r, g, b)
  const range = high - low
  const lightness = (high + low) / 2
  if (!range) return [0, 0, lightness, alpha]
  const sector =
    high === r ? (g - b) / range : high === g ? 2 + (b - r) / range : 4 + (r - g) / range
  const saturation = range / (lightness > 0.5 ? 2 - high - low : high + low)
  return [60 * (sector < 0 ? sector + 6 : sector), saturation, lightness, alpha]
}
