import { normalizeCSSColor } from '../../../../core/src/color/normalize'

// Reanimated has always accepted the native renderer's color syntax. Keep its
// RGB aliases and HWB alpha handling local to this driver so other CSS callers
// retain their existing grammar. The shared parser owns the color conversions.
const number = String.raw`[-+]?\d*\.?\d+`
const separator = String.raw`\s*,?\s*`
const channels = [number, number, number].join(separator)
const fourChannels = [number, number, number, number].join(String.raw`\s*,\s*`)
const rgbArgs = String.raw`\(\s*(?:(${channels})|(${fourChannels}|${channels}\s*/\s*${number}))\s*\)`
const rgba = new RegExp('rgba' + rgbArgs)
const rgb = new RegExp('rgb' + rgbArgs)
const hwbChannels = [number, number + '%', number + '%']
const hwb = new RegExp(
  String.raw`hwb\(\s*(?:(${hwbChannels.join(String.raw`\s*`)})|(${hwbChannels.join(separator)})\s*/\s*(${number}))\s*\)`
)

export default function normalizeColor(color: string): number | null {
  if (color.includes('rgb')) {
    const match = rgba.exec(color) ?? rgb.exec(color)
    if (match) {
      return normalizeCSSColor(match[1] ? `rgb(${match[1]})` : `rgba(${match[2]})`)
    }
  }

  if (color.includes('hwb(')) {
    const match = hwb.exec(color)
    if (!match) return null
    const opaque = normalizeCSSColor(`hwb(${match[1] ?? match[2]})`)
    if (opaque === null || match[3] === undefined) return opaque
    const alpha = Math.round(Math.max(0, Math.min(1, Number(match[3]))) * 255)
    return ((opaque & 0xffffff00) | alpha) >>> 0
  }

  return normalizeCSSColor(color)
}
