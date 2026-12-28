import { classifyBorderComponents, splitComponents } from './families/borderComponents'
function buildPropertyKinds() {
  const kinds: Record<string, number> = Object.create(null)
  for (const [index, properties] of [
    'shadowColor',
    'shadowOffset',
    'shadowOpacity',
    'shadowRadius',
    'matrix perspective rotateX rotateY rotateZ scaleZ skewX skewY',
    'textShadowColor textShadowOffset textShadowRadius',
    'border borderTop borderRight borderBottom borderLeft borderBlock borderInline outline',
    'padding paddingBlock paddingInline margin marginBlock marginInline inset insetBlock insetInline borderRadius',
  ].entries()) {
    for (const key of properties.split(' ')) kinds[key] = index + 1
  }
  return kinds
}
const propertyKinds = buildPropertyKinds()
export const propertyKind = (key: string) => propertyKinds[key] || 0

export function compositeValue<Context>(
  property: string,
  raw: string,
  context: Context,
  resolve: (context: Context, key: string, value: string) => unknown
) {
  const kind = propertyKind(property)
  if (kind < 7) return
  if (kind === 7) {
    const { width, style, color } = classifyBorderComponents(raw, property === 'outline')
    if (style === 'none' && !color) return 'none'
    const prefix = property === 'outline' ? 'outline' : 'border'
    return [
      width && resolve(context, `${prefix}Width`, width),
      style,
      color && resolve(context, `${prefix}Color`, color),
    ]
      .filter(Boolean)
      .join(' ')
  }
  // a one-component shorthand (margin="4px") has nothing to distribute;
  // the split is on whitespace, so without any there is nothing to match out
  if (!/\s/.test(raw)) return
  const parts = splitComponents(raw)
  if (parts.length > 1) {
    let value = ''
    for (const part of parts) {
      value += `${value ? ' ' : ''}${resolve(context, property, part)}`
    }
    return value
  }
}
export function normalizeTransition(
  raw: string,
  shorthands: Record<string, string | undefined>,
  canonicalTransitionProperty: (name: string) => string
) {
  return raw.replace(
    /\/\*[\s\S]*?\*\/|(["'])(?:\\.|(?!\1)[^\\])*\1|[A-Za-z_][\w-]*/g,
    (authored, quote, offset) => {
      if (
        quote ||
        raw.charCodeAt(offset + authored.length) === 40 ||
        (raw.charCodeAt(offset - 1) === 45 && raw.charCodeAt(offset - 2) === 45)
      ) {
        return authored
      }
      // the drivers file entries under the same names through
      // canonicalTransitionProperty, so a raw css string and a resolved
      // transition cannot disagree about what `y` or `rotateX` targets
      return canonicalTransitionProperty(shorthands[authored] || authored)
    }
  )
}
export const embeddedTokens = (raw: string, resolve: (word: string) => any) =>
  raw.replace(
    // the alpha suffix matches decimals too, so `$color/0.7` is handed to
    // resolve() whole and rejected as one token. matching only `\d+` split it
    // into `$color/0` plus a stray `.7`, which left the `.7` glued onto the
    // resolved value.
    /\/\*[\s\S]*?\*\/|(["'])(?:\\.|(?!\1)[^\\])*\1|[$A-Za-z_][\w.$-]*(?:\/\d*\.?\d+)?/g,
    (word, quote, offset) => {
      const before = raw.charCodeAt(offset - 1)
      return quote ||
        (word[0] !== '$' &&
          ((before >= 48 && before <= 57) ||
            before === 35 ||
            (before === 45 && raw.charCodeAt(offset - 2) === 45) ||
            raw.charCodeAt(offset + word.length) === 40))
        ? word
        : resolve(word)
    }
  )
