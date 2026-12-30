import { hasNativeRadiusDrawing } from 'thestralui/styling'
import { staticObject } from '../decisions/candidate'

// expandStyle writes every shorthand as four longhands, and fabric pays per prop
// on mount (200 views: 8.8ms as longhands, 5.7ms as shorthands). when a hoisted
// static style holds all four sides equal and no other key of that family, the
// shorthand resolves identically in yoga, and any longhand in a later style
// object still overrides it
const nativeShorthandFamilies: [string, string[], RegExp][] = [
  ['padding', ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'], /^padding/],
  ['margin', ['marginTop', 'marginRight', 'marginBottom', 'marginLeft'], /^margin/],
  [
    'borderWidth',
    ['borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth'],
    /^border.*Width$/,
  ],
  [
    'borderColor',
    ['borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor'],
    /^border.*Color$/,
  ],
  [
    'borderRadius',
    [
      'borderTopLeftRadius',
      'borderTopRightRadius',
      'borderBottomRightRadius',
      'borderBottomLeftRadius',
    ],
    /^border.*Radius$/,
  ],
]

export function collapseNativeShorthands(style: unknown) {
  if (!staticObject(style)) return style
  const keys = Object.keys(style)
  const collapsed = new Map<string, string>()
  for (const [shorthand, sides, family] of nativeShorthandFamilies) {
    const value = style[sides[0]]
    if (
      value !== undefined &&
      !(shorthand in style) &&
      sides.every((side) => style[side] === value) &&
      keys.filter((key) => family.test(key)).length === sides.length
    ) {
      for (const side of sides) collapsed.set(side, shorthand)
    }
  }
  if (!collapsed.size) return style
  const out: Record<string, unknown> = {}
  for (const key of keys) {
    const shorthand = collapsed.get(key)
    if (!shorthand) out[key] = style[key]
    else if (!(shorthand in out)) out[shorthand] = style[key]
  }
  return out
}

/**
 * native host styles contain only completed pixel metrics. this compact record
 * retains the authored text metric long enough for a DOM primitive or runtime
 * Text descendant to apply it against its effective font size.
 */
export type NativeTextMetrics = {
  fontSize?: number
  lineHeight?: number | `${number}px` | 'normal'
}

export function nativeTextMetrics(result: unknown): NativeTextMetrics | null {
  const value = (result as { nativeTextMetrics?: unknown } | null)?.nativeTextMetrics
  if (!staticObject(value)) return null
  const { fontSize, lineHeight } = value
  if (
    (fontSize !== undefined && typeof fontSize !== 'number') ||
    (lineHeight !== undefined &&
      typeof lineHeight !== 'number' &&
      typeof lineHeight !== 'string')
  ) {
    return null
  }
  return fontSize === undefined && lineHeight === undefined
    ? null
    : (value as NativeTextMetrics)
}

export function mergeNativeTextMetrics(
  current: NativeTextMetrics | null,
  next: NativeTextMetrics | null
): NativeTextMetrics | null {
  if (!current) return next
  if (!next) return current
  return {
    fontSize: next.fontSize ?? current.fontSize,
    lineHeight: next.lineHeight ?? current.lineHeight,
  }
}

export const measuredCornerReason =
  'Native rounded clips and non-solid borders require host layout'

export function createCornerCheck(needsCustomFit: boolean) {
  // Separate conditional props can supply the clip and its radius on the same view.
  let mayClipCorners = false
  let mayHaveRadius = false
  return (style: Record<string, unknown>) => {
    mayClipCorners ||= hasNativeRadiusDrawing(style)
    const collapsed = collapseNativeShorthands(style) as Record<string, unknown>
    const radiusKeys = Object.keys(collapsed).filter(
      (key) => key.startsWith('border') && key.endsWith('Radius')
    )
    mayHaveRadius ||= radiusKeys.some((key) => !!collapsed[key])
    // Native View applies the same overlap factor to all four corners of a scalar clip.
    needsCustomFit ||=
      hasNativeRadiusDrawing({
        borderStyle: style.borderStyle,
        outlineStyle: style.outlineStyle,
      }) ||
      radiusKeys.some(
        (key) =>
          key !== 'borderRadius' ||
          typeof collapsed[key] !== 'number' ||
          !Number.isFinite(collapsed[key]) ||
          collapsed[key] < 0
      )
    return mayClipCorners && mayHaveRadius && needsCustomFit
  }
}
