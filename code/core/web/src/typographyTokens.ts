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
  layout?: 'compactTab'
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
  const lineHeight = Math.round(size * entry.leading * 100) / 100
  const letterSpacing = usesArabicScript(options.language)
    ? 0
    : entry.letterSpacing * scale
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
