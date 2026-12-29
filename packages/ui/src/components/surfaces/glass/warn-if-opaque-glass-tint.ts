import { glassTintOpacity, maxGlassTintOpacity } from './tint-opacity'

const warnedTints = new Set<string>()

export function warnIfOpaqueGlassTint(
  authored: unknown,
  resolved: unknown,
  reason: unknown
) {
  if (process.env.NODE_ENV === 'production') return
  if (authored == null || (typeof reason === 'string' && reason.trim())) return
  const alpha = glassTintOpacity(resolved) ?? glassTintOpacity(authored)
  if (alpha === undefined || alpha <= maxGlassTintOpacity) return
  const key = String(authored) + '/' + alpha
  if (warnedTints.has(key)) return
  warnedTints.add(key)
  console.warn(
    `Glass tint "${String(authored)}" has ${+(alpha * 100).toFixed(2)}% opacity. ` +
      `Use at most ${maxGlassTintOpacity * 100}% so content remains visible, or supply an opaqueTint reason.`
  )
}
