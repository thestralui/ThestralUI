import { isAndroid, isIos } from '../../runtime/environment'
import { needsDefaultAndroidTypeface } from '@thestralui/core/typography/androidTypeface'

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
  letterSpacing = 0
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
    maxFontSizeMultiplier: 0,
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

// Symbols only need the authored size. Keep typeface selection and text
// layout out of the bundle when an app uses no role-based text.
export function typographyMetrics(name: TypographyRole, options: TypographyOptions) {
  const override = options.roles?.[name]
  const entry = override ? { ...roles[name], ...override } : roles[name]
  const target = options.platform ?? (isAndroid ? 'android' : isIos ? 'ios' : 'web')
  const scale = Number.isFinite(options.scale) && options.scale! > 0 ? options.scale! : 1
  const authoredSize =
    (target === 'web' && options.wide ? entry.wideSize : entry.size) * scale
  return { override, entry, target, scale, authoredSize }
}

/** The preview factor changes the base metrics. The OS user preference still applies once. */
export function getTypography(
  name: TypographyRole,
  options: TypographyOptions = {},
  layout?: 'compactTab' | 'choice' | 'insetChoice' | 'preview'
) {
  const { override, entry, target, scale, authoredSize } = typographyMetrics(
    name,
    options
  )
  const android = target === 'android'
  const web = target === 'web'
  const heading = entry.family === 'heading'
  const requested = (heading && options.headingFamily) || options.bodyFamily
  const family = requested && requested !== 'System' ? requested : defaults[target]
  // A compact bar reserves space for the icon and the gesture area. Its caption
  // can grow further on Material and web than in the fixed UIKit title area.
  const compactTab = name === 'caption' && layout === 'compactTab'
  const tabLimit = target === 'ios' ? 14 : 18
  const size = compactTab ? Math.min(authoredSize, tabLimit) : authoredSize
  const maxFontSizeMultiplier =
    compactTab && !web
      ? Math.min(entry.maxFontSizeMultiplier || Infinity, tabLimit / size)
      : entry.maxFontSizeMultiplier
  // Tracking separates cursive joins. Match an explicit Arab script on any
  // language, or a default Arabic-script language with no script override.
  // For example, ku-Arab preserves joins while ar-Latn uses normal tracking.
  const arabic =
    /^(?:[a-z]{2,3}-arab|(?:ar|fa|ur|ps|sd|ug|ckb|ks|bal)(?!-[a-z]{4}(?:-|$)))(?:-|$)/i.test(
      options.language ?? ''
    )
  // Android converts the font size and the line height from sp independently.
  // At 200% a 23.4 sp label can have a 76 px line for 72 px type at xhdpi.
  // RN's fixed line span also replaces the font padding. Display sizes are
  // beyond the steepest part of the sp curve, but the default hero leading
  // still clips dots under the baseline. Keep existing, more generous roles.
  const arabicLeading = !heading ? 2 : name === 'hero' ? 1.55 : 0
  const leading =
    android && arabic && options.largeText && !compactTab
      ? Math.max(arabicLeading, entry.leading)
      : entry.leading
  const lineHeight = Math.round(size * leading * 100) / 100
  // An inset choice reserves space around its label. Extend Android's
  // drawing bounds into that space for marks at the start of a wrapped
  // line and for the system high-contrast outline. Matching margins keep
  // the text advance, wrapping width and control height unchanged.
  const inkInset =
    android && name === 'label' && layout === 'insetChoice' ? Math.ceil(size / 12) : 0
  // At large Android sizes the inherited negative display tracking can
  // join adjacent capitals on the system face. Respect custom tracking.
  const naturalDisplaySpacing =
    android &&
    options.largeText &&
    name === 'display' &&
    family === defaults.android &&
    override?.letterSpacing == null
  const letterSpacing = arabic || naturalDisplaySpacing ? 0 : entry.letterSpacing * scale
  const { textStyle, materialRole } = entry
  const weight = options.boldText
    ? (String(Math.min(900, +entry.weight + 200)) as Weight)
    : entry.weight
  // RN Web accepts CSS lengths. RN's shared TextStyle declaration covers only native units.
  const length = (value: number): number =>
    web ? (`${value / 16}rem` as unknown as number) : value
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
      ...(android &&
        ((arabic && (heading || name === 'footnote' || layout === 'preview')) ||
          (name === 'label' && layout === 'choice' && (arabic || options.largeText)) ||
          inkInset > 0) && {
          overflow: 'visible' as const,
        }),
      ...(inkInset > 0 && { padding: inkInset, margin: -inkInset }),
      fontFamily:
        android && needsDefaultAndroidTypeface(family, weight) ? undefined : family,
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
