import {
  createThemes,
  type GetThemeContext,
  type ThemeChildren,
  type ThemeDefinitionContext,
  type ThemeDefinitionObject,
  type ThemeInputValue,
} from '@thestralui/create-theme'

import type { Theme, ThemeNames } from './generated'
import type { AuthoredTheme } from './themeTypes'
import { colorTokens as baseColorTokens, tokens, type ColorTokenName } from './tokens'

export { createThemes } from '@thestralui/create-theme'
export type { GetThemeContext, ThemeDefinitionContext } from '@thestralui/create-theme'
export { colorTokens, tailwindColors, tokens } from './tokens'

export const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const

// shadows are theme values, not tokens: a shadow that reads at all on a light
// surface disappears on a dark one, so each scheme carries its own ladder.
export const shadows = {
  light: {
    'shadow-1': 'rgba(0, 0, 0, 0.03)',
    'shadow-2': 'rgba(0, 0, 0, 0.06)',
    'shadow-3': 'rgba(0, 0, 0, 0.1)',
    'shadow-4': 'rgba(0, 0, 0, 0.17)',
    'shadow-5': 'rgba(0, 0, 0, 0.26)',
    'shadow-6': 'rgba(0, 0, 0, 0.36)',
    'shadow-7': 'rgba(0, 0, 0, 0.5)',
  },
  dark: {
    'shadow-1': 'rgba(0, 0, 0, 0.15)',
    'shadow-2': 'rgba(0, 0, 0, 0.23)',
    'shadow-3': 'rgba(0, 0, 0, 0.33)',
    'shadow-4': 'rgba(0, 0, 0, 0.45)',
    'shadow-5': 'rgba(0, 0, 0, 0.65)',
    'shadow-6': 'rgba(0, 0, 0, 0.8)',
    'shadow-7': 'rgba(0, 0, 0, 0.9)',
  },
} as const

export type ShadowName = keyof (typeof shadows)['light']

export type Shade = (typeof shades)[number]

type PaletteFromToken<Token> = Token extends `${infer Name}-${Shade}` ? Name : never
export type Palette = PaletteFromToken<ColorTokenName>

export type Scheme = 'light' | 'dark'
export type Level = 1 | 2 | 3 | 4

export const semanticThemeKeys = [
  'background',
  'background-hover',
  'background-press',
  'background-focus',
  'background-active',
  'border-color',
  'border-color-hover',
  'border-color-press',
  'border-color-focus',
  'color',
  'color-hover',
  'color-press',
  'color-focus',
  'placeholder-color',
  'outline-color',
  'shadow-color',
  'accent-background',
  'accent-color',
] as const

// The public tuple lists the roles supplied by a scale. The disabled stroke is derived.
export type SemanticThemeKey =
  | (typeof semanticThemeKeys)[number]
  | 'border-color-disabled'
export type ThemeScale<TokenName extends string = ColorTokenName> = Record<
  Exclude<SemanticThemeKey, 'shadow-color' | 'border-color-disabled'>,
  Shade | TokenName
> & { 'shadow-color': ShadowName }

// hover always steps paler and press always steps deeper, in both schemes: that is
// what a lift and a push read as, regardless of scheme. the light ground therefore
// sits one rung off pure white, because a ground pinned to white leaves hover
// nowhere to go and forces it to darken, which reads as the surface receding.
const light = {
  background: 50,
  'background-hover': 'white',
  'background-press': 100,
  'background-focus': 'white',
  'background-active': 'white',
  'border-color': 200,
  'border-color-hover': 300,
  'border-color-press': 200,
  'border-color-focus': 300,
  color: 950,
  'color-hover': 950,
  'color-press': 950,
  'color-focus': 950,
  'placeholder-color': 600,
  'outline-color': 400,
  'shadow-color': 'shadow-3',
  'accent-background': 'brand-600',
  'accent-color': 'brand-50',
} as const satisfies ThemeScale

const dark = {
  ...light,
  background: 950,
  'background-hover': 900,
  'background-press': 'black',
  'background-focus': 900,
  'background-active': 900,
  'border-color': 800,
  'border-color-hover': 700,
  'border-color-press': 800,
  'border-color-focus': 700,
  color: 50,
  'color-hover': 50,
  'color-press': 50,
  'color-focus': 50,
  'placeholder-color': 500,
  'shadow-color': 'shadow-3',
} as const satisfies ThemeScale

const boldLight = {
  background: 600,
  'background-hover': 500,
  'background-press': 700,
  'background-focus': 500,
  'background-active': 500,
  'border-color': 700,
  'border-color-hover': 600,
  'border-color-press': 700,
  'border-color-focus': 600,
  color: 50,
  'color-hover': 50,
  'color-press': 50,
  'color-focus': 50,
  'placeholder-color': 200,
  'outline-color': 400,
  'shadow-color': 'shadow-3',
  'accent-background': 'brand-50',
  'accent-color': 'brand-700',
} as const satisfies ThemeScale

const boldDark = {
  ...boldLight,
  background: 500,
  'background-hover': 400,
  'background-press': 600,
  'background-focus': 400,
  'background-active': 400,
  'border-color': 600,
  'border-color-hover': 500,
  'border-color-press': 600,
  'border-color-focus': 500,
  'shadow-color': 'shadow-3',
} as const satisfies ThemeScale

const tintLight = {
  background: 100,
  'background-hover': 50,
  'background-press': 200,
  'background-focus': 50,
  'background-active': 50,
  'border-color': 300,
  'border-color-hover': 400,
  'border-color-press': 300,
  'border-color-focus': 400,
  color: 700,
  'color-hover': 700,
  'color-press': 700,
  'color-focus': 700,
  'placeholder-color': 400,
  'outline-color': 400,
  'shadow-color': 'shadow-3',
  'accent-background': 'brand-600',
  'accent-color': 'brand-50',
} as const satisfies ThemeScale

const tintDark = {
  ...tintLight,
  background: 900,
  'background-hover': 800,
  'background-press': 950,
  'background-focus': 800,
  'background-active': 800,
  'border-color': 700,
  'border-color-hover': 600,
  'border-color-press': 700,
  'border-color-focus': 600,
  color: 200,
  'color-hover': 200,
  'color-press': 200,
  'color-focus': 200,
  'placeholder-color': 500,
  'outline-color': 600,
  'shadow-color': 'shadow-3',
} as const satisfies ThemeScale

const ladder = ['white', ...shades, 'black'] as const

export function raise<TokenName extends string>(
  scale: ThemeScale<TokenName>,
  steps: number
): ThemeScale<TokenName> {
  return Object.fromEntries(
    Object.entries(scale).map(([key, value]) => {
      if (!key.startsWith('background') && !key.startsWith('border-color')) {
        return [key, value]
      }
      const index = ladder.indexOf(value as (typeof ladder)[number])
      if (index === -1) return [key, value]
      return [key, ladder[Math.max(0, Math.min(ladder.length - 1, index + steps))]]
    })
  ) as ThemeScale<TokenName>
}

// a level steps the surface AWAY from the page ground, so it stands out more:
// deeper in light, paler in dark. one rung per level, because the neutral ramp is
// monotonic now: a rung is worth about 5 points of perceptual lightness at the pale
// end and 10-15 at the dark end, which reads in both. this deliberately does NOT
// accelerate. it used to, purely to escape tailwind gray's squashed pale end, and
// against a monotonic ramp that acceleration overshoots instead, jumping the first
// dark level 25 points into mid-grey.
const levelSteps = [0, 1, 2, 3] as const

// tint grounds mid-ramp with its type only a few rungs away, so walking just the
// background closes the contrast gap: light tint is already at 4.5:1 on its ground
// and fails at every step past it. its levels walk the type along with the surface
// and step one rung at a time, which caps tint at three real levels: a fourth lands
// on 400, which drops under 4.5:1 against every type shade the ramp still has.
const tintSteps = [0, 1, 2, 2] as const
const tintType = { light: [700, 800, 900, 900], dark: [200, 100, 50, 50] } as const

function tintLevel<TokenName extends string>(
  scale: ThemeScale<TokenName>,
  scheme: Scheme,
  level: Level
): ThemeScale<TokenName> {
  const steps = scheme === 'light' ? tintSteps[level - 1] : -tintSteps[level - 1]
  const color = tintType[scheme][level - 1]
  return {
    ...raise(scale, steps),
    color,
    'color-hover': color,
    'color-press': color,
    'color-focus': color,
  }
}

// the selected state: the background moves to the scale's `background-active`
// rung, which sits one step toward white from the resting background in every
// scale, and every hover/press/focus shift pins to its resting value, because
// a selected surface has no hover or press state. the ramp is untouched:
// color-1..color-11 stay absolute rungs in every state. `raise` walks
// `background-active` alongside `background`, so levels keep the same
// one-rung relationship without special handling here.
export function activeScale<TokenName extends string>(
  scale: ThemeScale<TokenName>
): ThemeScale<TokenName> {
  const background = scale['background-active']
  return {
    ...scale,
    background,
    'background-hover': background,
    'background-press': background,
    'background-focus': background,
    'border-color-hover': scale['border-color'],
    'border-color-press': scale['border-color'],
    'border-color-focus': scale['border-color'],
    'color-hover': scale.color,
    'color-press': scale.color,
    'color-focus': scale.color,
  }
}

export const scales = {
  normal: {
    light: {
      1: light,
      2: raise(light, levelSteps[1]),
      3: raise(light, levelSteps[2]),
      4: raise(light, levelSteps[3]),
    },
    dark: {
      1: dark,
      2: raise(dark, -levelSteps[1]),
      3: raise(dark, -levelSteps[2]),
      4: raise(dark, -levelSteps[3]),
    },
  },
  // brand is already the loudest surface in the system, so it does not nest: a
  // level under it has nowhere louder to go. these stay flat so a stray nesting
  // is a no-op rather than a wrong-direction shift.
  bold: {
    light: { 1: boldLight, 2: boldLight, 3: boldLight, 4: boldLight },
    dark: { 1: boldDark, 2: boldDark, 3: boldDark, 4: boldDark },
  },
  tint: {
    light: {
      1: tintLight,
      2: tintLevel(tintLight, 'light', 2),
      3: tintLevel(tintLight, 'light', 3),
      4: tintLevel(tintLight, 'light', 4),
    },
    dark: {
      1: tintDark,
      2: tintLevel(tintDark, 'dark', 2),
      3: tintLevel(tintDark, 'dark', 3),
      4: tintLevel(tintDark, 'dark', 4),
    },
  },
} as const

export type Treatment = keyof typeof scales

export type DefaultRecipe = {
  scheme: Scheme
  palette: Palette
  treatment?: Treatment
  level?: Level
  active?: boolean
}

export type Ramp<PaletteName extends string = Palette> = Record<
  `color-${Level | 5 | 6 | 7 | 8 | 9 | 10 | 11}`,
  `${PaletteName}-${Shade}`
>

// color-1 sits nearest the background and color-11 nearest the type in every
// theme. the scheme alone gets that wrong for a scale whose background is
// deeper than its type (bold in light), so when the scale is given it decides
// the direction and the scheme is only the fallback for values off the ladder.
export function rampReversed(scheme: Scheme, scale?: ThemeScale<string>): boolean {
  if (scale) {
    const background = ladder.indexOf(scale.background as (typeof ladder)[number])
    const color = ladder.indexOf(scale.color as (typeof ladder)[number])
    if (background !== -1 && color !== -1) return background > color
  }
  return scheme === 'dark'
}

export function ramp<const PaletteName extends string>(
  palette: PaletteName,
  scheme: Scheme,
  scale?: ThemeScale<string>
): Ramp<PaletteName> {
  const ordered = rampReversed(scheme, scale) ? [...shades].reverse() : shades
  return Object.fromEntries(
    ordered.map((shade, index) => [`color-${index + 1}`, `${palette}-${shade}`])
  ) as Ramp<PaletteName>
}

export function fromShades<const PaletteName extends string, TokenName extends string>(
  palette: PaletteName,
  scale: ThemeScale<TokenName>
): Record<SemanticThemeKey, `${PaletteName}-${Shade}` | TokenName> {
  const resolved = Object.fromEntries(
    Object.entries(scale).map(([key, value]) => [
      key,
      typeof value === 'number' ? `${palette}-${value}` : value,
    ])
  ) as Record<SemanticThemeKey, `${PaletteName}-${Shade}` | TokenName>
  resolved['border-color-disabled'] = resolved['border-color']
  return resolved
}

export type PaletteRecipe = {
  scheme: Scheme
  palette: string
  treatment?: Treatment
  level?: Level
  active?: boolean
}

type ResolvedPaletteTheme = Record<keyof Ramp | SemanticThemeKey | ShadowName, string>
export type PaletteTheme = AuthoredTheme<ResolvedPaletteTheme>

// sRGB channels of a hex, rgb() or hsl() color, which is every form a palette
// is authored in. anything else is unknown and leaves the theme untouched.
function channels(color: string, opaqueOnly: boolean): [number, number, number] | null {
  const value = color.trim().toLowerCase()
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(value)
  if (hex) {
    const digits =
      hex[1].length < 6
        ? hex[1]
            .split('')
            .map((digit) => digit + digit)
            .join('')
        : hex[1]
    if (opaqueOnly && digits.length === 8 && !digits.endsWith('ff')) return null
    return [0, 2, 4].map((offset) => parseInt(digits.slice(offset, offset + 2), 16)) as [
      number,
      number,
      number,
    ]
  }
  const fn = /^(rgba?|hsla?)\((.+)\)$/.exec(value)
  if (!fn) return null
  const parts = fn[2].split(/[\s,/]+/).filter(Boolean)
  if (parts.length < 3) return null
  if (opaqueOnly && parts[3]) {
    const alpha = Number.parseFloat(parts[3]) / (parts[3].endsWith('%') ? 100 : 1)
    if (alpha < 1) return null
  }
  const numbers = parts.slice(0, 3).map((part) => Number.parseFloat(part))
  if (numbers.some((number) => Number.isNaN(number))) return null
  if (fn[1].startsWith('rgb')) {
    return numbers.map((channel, index) =>
      Math.max(
        0,
        Math.min(255, parts[index].endsWith('%') ? (channel * 255) / 100 : channel)
      )
    ) as [number, number, number]
  }
  const [hue, saturation, lightness] = [numbers[0], numbers[1] / 100, numbers[2] / 100]
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation
  const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1))
  const sector = Math.floor((((hue % 360) + 360) % 360) / 60)
  const [r, g, b] = [
    [chroma, x, 0],
    [x, chroma, 0],
    [0, chroma, x],
    [0, x, chroma],
    [x, 0, chroma],
    [chroma, 0, x],
  ][sector]
  const m = lightness - chroma / 2
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}

function luminance(color: string, opaqueOnly = false): number | null {
  const rgb = channels(color, opaqueOnly)
  if (!rgb) return null
  const [r, g, b] = rgb.map((channel) => {
    const unit = channel / 255
    return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

const MIN_TEXT_CONTRAST = 4.5
const MIN_OUTLINE_CONTRAST = 3

const mirroredShade: Record<Shade, Shade> = {
  50: 950,
  100: 900,
  200: 800,
  300: 700,
  400: 600,
  500: 500,
  600: 400,
  700: 300,
  800: 200,
  900: 100,
  950: 50,
}

// a scale names its type by position: 50 on a 600 fill, brand-50 on
// brand-600. that holds for a mid or deep palette and fails on a pale one,
// where the fill is lighter than its type. so where a palette fill carries
// type, the bold surface and the accent pair, a named type that cannot reach
// 4.5:1 on its fill gives way to its mirror across the ramp (50 to 950, 200
// to 800) when that reads better. neutral surfaces keep the scale's word, and the ramp stays absolute.
function readable(
  theme: ResolvedPaletteTheme,
  colors: Record<string, string>,
  bold: boolean,
  lightTint: boolean,
  selectedFrom?: string
): ResolvedPaletteTheme {
  const pairs: [keyof ResolvedPaletteTheme, (keyof ResolvedPaletteTheme)[]][] = [
    ['accent-background', ['accent-color']],
  ]
  if (bold)
    pairs.push(['background', ['color', 'color-hover', 'color-press', 'color-focus']])
  const valueOf = (token: string, opaqueOnly = false) =>
    luminance(colors[token] ?? token, opaqueOnly)
  for (const [fill, keys] of pairs) {
    const fillLuminance = valueOf(theme[fill])
    if (fillLuminance === null) continue
    for (const key of keys) {
      const named = theme[key]
      const match = /^(.*)-(\d+)$/.exec(named)
      const shade = match ? (Number(match[2]) as Shade) : null
      if (!match || !shade || !(shade in mirroredShade)) continue
      const mirrored = `${match[1]}-${mirroredShade[shade]}`
      const namedLuminance = valueOf(named)
      const mirroredLuminance = mirrored in colors ? valueOf(mirrored) : null
      if (namedLuminance === null || mirroredLuminance === null) continue
      const namedContrast = contrast(fillLuminance, namedLuminance)
      if (namedContrast >= MIN_TEXT_CONTRAST) continue
      if (contrast(fillLuminance, mirroredLuminance) > namedContrast)
        theme[key] = mirrored
    }
  }
  // Keep the largest visible state change that still leaves the text
  // readable. A ramp may jump straight past the contrast limit, so walk
  // from the requested color back toward the safe end of the interval.
  function limitShift(
    from: string,
    toward: string,
    against: string,
    minimum: number,
    refine = true
  ) {
    const ink = valueOf(against, true)
    const fill = valueOf(from, true)
    if (ink === null || fill === null || contrast(ink, fill) >= minimum) return from
    const start = channels(colors[from] ?? from, true)
    const end = channels(colors[toward] ?? toward, true)
    if (!start || !end) return from
    const mix = (fraction: number) => {
      const rgb = start.map((c, i) => Math.round(c + (end[i]! - c) * fraction))
      return '#' + rgb.map((c) => c.toString(16).padStart(2, '0')).join('')
    }
    // Preserve the existing press stops and never collapse feedback into
    // the resting surface. For new corrections, refine the first passing
    // interval down to the nearest rounded sRGB shade on the same ramp.
    for (let step = 1; step < 32; step++) {
      let high = step / 32
      let candidate = mix(high)
      if (contrast(ink, luminance(candidate)!) < minimum) continue
      if (!refine) return candidate
      let low = (step - 1) / 32
      for (let i = 0; i < 12; i++) {
        const mid = (low + high) / 2
        const shade = mix(mid)
        if (contrast(ink, luminance(shade)!) >= minimum) {
          high = mid
          candidate = shade
        } else low = mid
      }
      return candidate
    }
    return from
  }

  // Move muted text and strokes toward the text on the same ramp,
  // stopping at the first legible shade so their emphasis stays distinct.
  const background = valueOf(theme.background)
  const type = /^(.*)-(\d+)$/.exec(theme.color)
  if (background !== null && type) {
    for (const [key, minimum] of [
      ['placeholder-color', MIN_TEXT_CONTRAST],
      ['outline-color', MIN_OUTLINE_CONTRAST],
      ['border-color-disabled', MIN_OUTLINE_CONTRAST],
    ] as const) {
      const named = /^(.*)-(\d+)$/.exec(theme[key])
      if (!named || named[1] !== type[1]) continue
      const from = shades.indexOf(Number(named[2]) as Shade)
      const to = shades.indexOf(Number(type[2]) as Shade)
      if (from < 0 || to < 0) continue
      const direction = Math.sign(to - from)
      let best = -1
      for (let i = from; ; i += direction) {
        const candidate = `${named[1]}-${shades[i]}`
        const luminance = valueOf(candidate, key === 'border-color-disabled')
        if (luminance !== null) {
          const ratio = contrast(background, luminance)
          if (ratio > best) {
            theme[key] = candidate
            best = ratio
          }
          if (ratio >= minimum) break
        }
        if (i === to) break
      }
      if (key === 'border-color-disabled' && best < minimum) {
        theme[key] = contrast(background, 0) > contrast(background, 1) ? 'black' : 'white'
      }
    }
  }

  // Hover, focus and selection share a lift. A selected theme pins every
  // state to that same lift, even when nested under another selected level.
  const lift = limitShift(
    theme['background-active'],
    selectedFrom ?? theme.background,
    theme.color,
    MIN_TEXT_CONTRAST
  )
  theme['background-active'] = lift
  theme['background-hover'] = lift
  theme['background-focus'] = lift
  if (selectedFrom) {
    theme.background = lift
    theme['background-press'] = lift
  } else if (lightTint) {
    theme['background-press'] = limitShift(
      theme['background-press'],
      theme.background,
      theme.color,
      MIN_TEXT_CONTRAST,
      false
    )
  }

  // Move the edge toward its text on the same ramp, stopping as soon
  // as the control is distinct from the surface.
  theme['border-color'] = limitShift(
    theme['border-color'],
    theme.color,
    theme.background,
    MIN_OUTLINE_CONTRAST
  )
  if (selectedFrom) {
    theme['border-color-hover'] = theme['border-color']
    theme['border-color-press'] = theme['border-color']
    theme['border-color-focus'] = theme['border-color']
  }
  return theme
}

export function getTheme({
  recipe,
  tokens: themeTokens,
}:
  | GetThemeContext<typeof tokens, DefaultRecipe>
  | GetThemeContext<{ color: Record<string, string> }, PaletteRecipe>): Record<
  keyof Ramp | SemanticThemeKey | ShadowName,
  ThemeInputValue<typeof tokens>
> {
  const resting = scales[recipe.treatment ?? 'normal'][recipe.scheme][recipe.level ?? 1]
  const scale = recipe.active ? activeScale(resting) : resting
  const schemeShadows = shadows[recipe.scheme]
  // the implementation reads the token values it is handed, so the same
  // builder serves the default tree and palette trees alike
  return readable(
    {
      ...ramp(recipe.palette, recipe.scheme, scale),
      ...fromShades(recipe.palette, scale),
      ...schemeShadows,
      // the scale names a step on the ladder; the scheme decides what it is worth
      'shadow-color': schemeShadows[scale['shadow-color']],
    },
    themeTokens.color,
    recipe.treatment === 'bold',
    recipe.treatment === 'tint' && recipe.scheme === 'light' && !recipe.active,
    recipe.active ? fromShades(recipe.palette, resting).background : undefined
  ) as Record<keyof Ramp | SemanticThemeKey | ShadowName, ThemeInputValue<typeof tokens>>
}

/** eleven colors, from the 50 shade (palest) to 950 (deepest) */
export type PaletteRamp = readonly string[]

export type PaletteTokens<Palettes extends Record<string, PaletteRamp>> = {
  [Name in keyof Palettes & string as `${Name}-${Shade}`]: string
}

/** color tokens for palettes: `{ brand: [...] }` becomes `brand-50` through `brand-950` */
export function paletteTokens<const Palettes extends Record<string, PaletteRamp>>(
  palettes: Palettes
): PaletteTokens<Palettes> {
  const result: Record<string, string> = {}
  for (const name in palettes) {
    const colors = palettes[name]
    if (colors.length !== shades.length) {
      throw new Error(
        `palette "${name}" needs ${shades.length} colors from shade 50 to 950, got ${colors.length}`
      )
    }
    shades.forEach((shade, index) => {
      result[`${name}-${shade}`] = colors[index]
    })
  }
  return result as PaletteTokens<Palettes>
}

export type PaletteThemesInput = {
  surface?: PaletteRamp
  brand?: PaletteRamp
} & Record<string, PaletteRamp>

/**
 * the whole theme system from your own palettes. `surface` grounds light and
 * dark (mauve when absent), `brand` fills the accent tint, the emphasis
 * `brand` theme and `accent-background` (blue when absent), and any other name
 * becomes a ramp addressable as `name-50` through `name-950`. dark reads each
 * ramp in reverse, so one ramp per palette covers both schemes, and every
 * role (background, hover, press, border, type, placeholder, accent) derives.
 */
export function createPaletteThemes<const Palettes extends PaletteThemesInput>(
  palettes: Palettes
): {
  colorTokens: typeof baseColorTokens & PaletteTokens<Palettes>
  themes: Record<ThemeNames, Theme>
} {
  const colorTokens = { ...baseColorTokens, ...paletteTokens(palettes) }
  const surface = palettes.surface ? 'surface' : 'mauve'
  const paletteTree = {
    ...tree,
    light: { scheme: 'light', palette: surface },
    dark: { scheme: 'dark', palette: surface },
    children: {
      ...tree.children,
      ...(palettes.brand
        ? { brand: { palette: 'brand', treatment: 'bold', children: levels() } }
        : {}),
    },
  } as const
  // the tree is the default tree regrounded, so its names are the generated
  // names, and Theme leaves the values as loose as the stock config types them
  const themes: Record<ThemeNames, Theme> = createThemes<
    { color: Record<string, string> },
    typeof paletteTree,
    ResolvedPaletteTheme
  >({ color: colorTokens }, paletteTree, { getTheme })
  return { colorTokens, themes }
}

type LevelParent = Record<string, unknown> & { level?: Level }
type LevelDefinition<Depth extends number> = (
  context: ThemeDefinitionContext<LevelParent>
) => { level: Level; children: LevelChildren<Depth> } | null

export type LevelChildren<Depth extends number = 4> = Depth extends 4
  ? {
      level2: LevelDefinition<3>
      level3: LevelDefinition<3>
      level4: LevelDefinition<3>
    }
  : Depth extends 3
    ? {
        level2: LevelDefinition<2>
        level3: LevelDefinition<2>
        level4: LevelDefinition<2>
      }
    : Depth extends 2
      ? {
          level2: LevelDefinition<1>
          level3: LevelDefinition<1>
          level4: LevelDefinition<1>
        }
      : Depth extends 1
        ? {
            level2: LevelDefinition<0>
            level3: LevelDefinition<0>
            level4: LevelDefinition<0>
          }
        : {}

function createLevels(max: Level, depth: 4): LevelChildren<4>
function createLevels(max: Level, depth: 3): LevelChildren<3>
function createLevels(max: Level, depth: 2): LevelChildren<2>
function createLevels(max: Level, depth: 1): LevelChildren<1>
function createLevels(max: Level, depth: 0): LevelChildren<0>
function createLevels(max: Level, depth: number): ThemeChildren
function createLevels(max: Level, depth: number): ThemeChildren {
  if (depth === 0) return {}

  const raiseLevel =
    (by: number) =>
    ({ parent }: ThemeDefinitionContext<LevelParent>): ThemeDefinitionObject | null => {
      const current = parent.level ?? 1
      const level = Math.min(current + by, max) as Level
      if (level === current) return null
      return { level, children: createLevels(max, depth - 1) }
    }

  return {
    level2: raiseLevel(1),
    level3: raiseLevel(2),
    level4: raiseLevel(3),
  }
}

export function levels(max: Level = 4): LevelChildren {
  return createLevels(max, 4)
}

export const tree = {
  light: { scheme: 'light', palette: 'mauve' },
  dark: { scheme: 'dark', palette: 'mauve' },
  children: {
    ...levels(),
    accent: { palette: 'brand', treatment: 'tint', children: levels(3) },
    // brand is the emphasis surface, and in v3 emphasis means the high contrast
    // flip of whatever it sits on: a checked checkbox, an "on" toggle, a
    // tooltip, a primary button. it resolves to the same theme as `inverse`,
    // and the separate name is what a design system redefines when it wants its
    // own emphasis look without touching what `inverse` means.
    brand: ({ parent }: ThemeDefinitionContext) => ({
      scheme: parent.scheme === 'light' ? 'dark' : 'light',
      children: levels(),
    }),
    inverse: ({ parent }: ThemeDefinitionContext) => ({
      scheme: parent.scheme === 'light' ? 'dark' : 'light',
      children: levels(),
    }),
    // the selected state. the marker rides the recipe (not `values`) so it
    // survives deeper nesting: anything mounted under an active theme stays
    // active until a definition clears it.
    active: { active: true, children: levels() },
    // black and white name a scheme outright, where `inverse` only flips
    // whichever one the parent happened to be. a menu that has to read as dark
    // over a light page asks for `black` and gets it wherever it is mounted.
    // both resolve from any parent, so `light_black` and `dark_black` are the
    // same theme as `dark`, and deduplicate onto it.
    black: { scheme: 'dark', children: levels() },
    white: { scheme: 'light', children: levels() },
    red: { palette: 'red', treatment: 'tint', children: levels(3) },
    yellow: { palette: 'yellow', treatment: 'tint', children: levels(3) },
    green: { palette: 'green', treatment: 'tint', children: levels(3) },
  },
} as const

export const themes = createThemes<
  { color: Record<string, string> },
  typeof tree,
  ResolvedPaletteTheme
>(tokens, tree, { getTheme })
