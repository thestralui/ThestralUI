// React Native packs static colors as ARGB. Blend translucent colors in
// sRGB before computing the WCAG relative luminance and contrast ratio.
function luminance(color: number, surface: number) {
  const alpha = (color >>> 24) / 255
  function channel(shift: number) {
    const value =
      (((color >>> shift) & 255) * alpha + ((surface >>> shift) & 255) * (1 - alpha)) /
      255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0)
}

export function contrastingColor(color: number, surface = 0) {
  const level = luminance(color, surface) + 0.05
  return level / 0.05 >= 1.05 / level ? '#000000' : '#ffffff'
}

export function readableText(text: number, background: number) {
  const ink = luminance(text, background) + 0.05
  const fill = luminance(background, 0) + 0.05
  return Math.max(ink, fill) / Math.min(ink, fill) >= 4.5
}
