import { isAndroid, isIos } from '@thestralui/constants'
import { needsDefaultAndroidTypeface } from '@thestralui/helpers'

type Platform = 'ios' | 'android' | 'web'
type Weight = '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900'
type TextStyle =
  | 'caption2'
  | 'caption1'
  | 'footnote'
  | 'subheadline'
  | 'callout'
  | 'body'
  | 'headline'
  | 'title3'
  | 'title2'
  | 'title1'
  | 'largeTitle'

interface RoleDefinition {
  family: 'body' | 'heading'
  size: number
  wideSize: number
  weight: Weight
  leading: number
  letterSpacing: number
  textStyle: TextStyle
  materialRole: string
  maxFontSizeMultiplier: number
}

function role(
  family: RoleDefinition['family'],
  size: number,
  wideSize: number,
  weight: Weight,
  textStyle: TextStyle,
  materialRole: string,
  leading = 1.25,
  letterSpacing = 0,
  maxFontSizeMultiplier = 0
): RoleDefinition {
  return {
    family,
    size,
    wideSize,
    weight,
    textStyle,
    materialRole,
    leading,
    letterSpacing,
    maxFontSizeMultiplier,
  }
}

// Android uses these Material roles in sp. iOS uses the corresponding UIFontMetrics curve.
const roles = {
  eyebrow: role('body', 11, 11, '500', 'caption2', 'labelSmall', 1.25, 0.2),
  caption: role('body', 12, 13, '400', 'caption1', 'bodySmall'),
  footnote: role('body', 13, 13, '400', 'footnote', 'bodySmall'),
  label: role('body', 15, 15, '600', 'subheadline', 'labelLarge'),
  subheadline: role('body', 15, 15, '400', 'subheadline', 'bodyMedium'),
  body: role('body', 17, 16, '400', 'body', 'bodyLarge'),
  title: role('heading', 22, 20, '700', 'title2', 'titleLarge', 1.23),
  display: role('heading', 34, 36, '800', 'largeTitle', 'headlineLarge', 1.2, -0.4),
  hero: role('heading', 40, 44, '800', 'largeTitle', 'displaySmall', 1.2, -0.4),
}

export type TypographyRole = keyof typeof roles
export interface TypographyOptions {
  /** BCP 47 content language, including any explicit script subtag. */
  language?: string
  platform?: Platform
  /** Increase the role weight when the user requests heavier text. */
  boldText?: boolean
  /** Use accessibility line metrics. The provider follows the Android system setting. */
  largeText?: boolean
  bodyFamily?: string
  headingFamily?: string
  wide?: boolean
  scale?: number
  roles?: Partial<Record<TypographyRole, Partial<RoleDefinition>>>
}

const defaults: Record<Platform, string> = {
  web: 'system-ui, sans-serif',
  ios: 'System',
  android: 'sans-serif',
}
const platform = isAndroid ? 'android' : isIos ? 'ios' : 'web'

// Tracking separates cursive joins. On iOS TextKit can also fail to finish shaping
// a right-aligned Arabic run when its tracked width rounds down to the available width.
function usesArabicScript(language: string | undefined) {
  if (!language) return false
  const script = language.match(/^[a-z]{2,3}-([a-z]{4})(?:-|$)/i)?.[1]
  if (script) return script.toLowerCase() === 'arab'
  return /^(?:ar|fa|ur|ps|sd|ug|ckb|ks|bal)(?:-|$)/i.test(language)
}

/** The preview factor changes the base metrics. The OS user preference still applies once. */
export function getTypography(
  name: TypographyRole,
  options: TypographyOptions = {},
  layout?: 'compactTab' | 'choice' | 'insetChoice' | 'preview'
) {
  const entry = options.roles?.[name]
    ? { ...roles[name], ...options.roles[name] }
    : roles[name]
  const target = options.platform ?? platform
  const requested =
    (entry.family === 'heading' && options.headingFamily) || options.bodyFamily
  const family = requested && requested !== 'System' ? requested : defaults[target]
  const scale =
    options.scale && options.scale > 0 && Number.isFinite(options.scale)
      ? options.scale
      : 1
  const authoredSize =
    (target === 'web' && options.wide ? entry.wideSize : entry.size) * scale
  // A compact bar reserves space for the icon and the gesture area. Its caption
  // can grow further on Material and web than in the fixed UIKit title area.
  const compactTab = name === 'caption' && layout === 'compactTab'
  const tabLimit = target === 'ios' ? 14 : 18
  const size = compactTab ? Math.min(authoredSize, tabLimit) : authoredSize
  const maxFontSizeMultiplier =
    compactTab && target !== 'web'
      ? Math.min(entry.maxFontSizeMultiplier || Infinity, tabLimit / size)
      : entry.maxFontSizeMultiplier
  const arabic = usesArabicScript(options.language)
  // Android converts the font size and the line height from sp independently.
  // At 200% a 23.4 sp label can have a 76 px line for 72 px type at xhdpi.
  // RN's fixed line span also replaces the font padding. Display sizes are
  // beyond the steepest part of the sp curve, but the default hero leading
  // still clips dots under the baseline. Keep existing, more generous roles.
  const arabicLeading = entry.family === 'body' ? 2 : name === 'hero' ? 1.55 : 0
  const leading =
    target === 'android' && arabic && options.largeText && !compactTab
      ? Math.max(arabicLeading, entry.leading)
      : entry.leading
  const lineHeight = Math.round(size * leading * 100) / 100
  // An inset choice reserves space around its label. Extend Android's
  // drawing bounds into that space for marks at the start of a wrapped
  // line and for the system high-contrast outline. Matching margins keep
  // the text advance, wrapping width and control height unchanged.
  const inkInset =
    target === 'android' && name === 'label' && layout === 'insetChoice'
      ? Math.ceil(size / 12)
      : 0
  // At large Android sizes the inherited negative display tracking can
  // join adjacent capitals on the system face. Respect custom tracking.
  const naturalDisplaySpacing =
    target === 'android' &&
    options.largeText &&
    name === 'display' &&
    family === defaults.android &&
    options.roles?.[name]?.letterSpacing == null
  const letterSpacing = arabic || naturalDisplaySpacing ? 0 : entry.letterSpacing * scale
  const { textStyle, materialRole } = entry
  const weight = options.boldText
    ? (String(Math.min(900, Number(entry.weight) + 200)) as Weight)
    : entry.weight
  // RN Web accepts CSS lengths. RN's shared TextStyle declaration covers only native units.
  const length = (value: number): number =>
    target === 'web' ? (`${value / 16}rem` as unknown as number) : value
  return {
    family,
    size,
    weight,
    lineHeight,
    letterSpacing,
    textStyle,
    materialRole,
    maxFontSizeMultiplier,
    style: {
      // Final Arabic letters can extend beyond their measured advance. At
      // large system sizes the nonlinear sp curve can also put accents and
      // descenders outside the line. Let choices use their existing inset
      // without moving neighbouring controls when the language changes.
      // In a right-aligned ellipsized preview, the first Latin glyph of
      // the last line can also extend into the card's existing gutter.
      ...(target === 'android' &&
        ((arabic &&
          (entry.family === 'heading' || name === 'footnote' || layout === 'preview')) ||
          (name === 'label' && layout === 'choice' && (arabic || options.largeText)) ||
          inkInset > 0) && {
          overflow: 'visible' as const,
        }),
      ...(inkInset > 0 && { padding: inkInset, margin: -inkInset }),
      fontFamily:
        target === 'android' && needsDefaultAndroidTypeface(family, weight)
          ? undefined
          : family,
      fontSize: length(size),
      fontWeight: weight,
      lineHeight: length(lineHeight),
      letterSpacing: length(letterSpacing),
    },
    textProps: {
      allowFontScaling: true,
      dynamicTypeRamp: textStyle,
      maxFontSizeMultiplier,
    },
  }
}
