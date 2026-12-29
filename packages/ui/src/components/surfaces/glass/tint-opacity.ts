import { normalizeCSSColor } from '../../../../../core/src/color/normalize'

/** Maximum authored surface tint. The platform controls accessibility opacity. */
export const maxGlassTintOpacity = 0.6

export function glassTintOpacity(value: unknown): number | undefined {
  if (typeof value !== 'string') {
    if (
      value &&
      typeof value === 'object' &&
      'dynamic' in value &&
      value.dynamic &&
      typeof value.dynamic === 'object'
    ) {
      // These are colors authored by the caller, including optional contrast variants.
      // The system's own compositing never enters this object.
      const colors = value.dynamic as Record<string, unknown>
      const alphas = ['light', 'dark', 'highContrastLight', 'highContrastDark']
        .map((key) => glassTintOpacity(colors[key]))
        .filter((alpha): alpha is number => alpha !== undefined)
      return alphas.length ? Math.max(...alphas) : undefined
    }
    return
  }
  const color = value.trim()
  const suffix = /^[^/()]+\/(\d{1,3})$/.exec(color)
  if (suffix) return Number(suffix[1]) / 100
  // Preserve authored precision and support CSS Color 4 slash and percentage alpha.
  const fn = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\((.*)\)$/i.exec(color)
  if (fn) {
    const channels = fn[1].split(',')
    const alpha = fn[1].includes('/') ? fn[1].split('/').at(-1) : channels[3]
    if (alpha === undefined) return 1
    const numeric = /^\s*([-+]?(?:\d+\.?\d*|\.\d+))(%?)\s*$/.exec(alpha)
    return numeric ? Number(numeric[1]) / (numeric[2] ? 100 : 1) : undefined
  }
  const rgba = normalizeCSSColor(color.toLowerCase())
  if (rgba != null) return (rgba & 255) / 255
}
