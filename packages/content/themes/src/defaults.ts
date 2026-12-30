import type { ColorTokenName } from './tokens'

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
export const light = {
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

export const dark = {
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

export const boldLight = {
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

export const boldDark = {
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

export const tintLight = {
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

export const tintDark = {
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

// a level steps the surface AWAY from the page ground, so it stands out more:
// deeper in light, paler in dark. one rung per level, because the neutral ramp is
// monotonic now: a rung is worth about 5 points of perceptual lightness at the pale
// end and 10-15 at the dark end, which reads in both. this deliberately does NOT
// accelerate. it used to, purely to escape tailwind gray's squashed pale end, and
// against a monotonic ramp that acceleration overshoots instead, jumping the first
// dark level 25 points into mid-grey.
export const levelSteps = [0, 1, 2, 3] as const

// tint grounds mid-ramp with its type only a few rungs away, so walking just the
// background closes the contrast gap: light tint is already at 4.5:1 on its ground
// and fails at every step past it. its levels walk the type along with the surface
// and step one rung at a time, which caps tint at three real levels: a fourth lands
// on 400, which drops under 4.5:1 against every type shade the ramp still has.
export const tintSteps = [0, 1, 2, 2] as const
export const tintType = { light: [700, 800, 900, 900], dark: [200, 100, 50, 50] } as const

export function defaultTree<
  Children,
  Context extends { parent: Record<string, unknown> },
  TintChildren = Children,
>(levels: { (): Children; (max: 3): TintChildren }) {
  return {
    light: { scheme: 'light', palette: 'mauve' },
    dark: { scheme: 'dark', palette: 'mauve' },
    children: {
      ...(levels() as Readonly<Children>),
      accent: { palette: 'brand', treatment: 'tint', children: levels(3) },
      // brand is the emphasis surface, and in v3 emphasis means the high contrast
      // flip of whatever it sits on: a checked checkbox, an "on" toggle, a
      // tooltip, a primary button. it resolves to the same theme as `inverse`,
      // and the separate name is what a design system redefines when it wants its
      // own emphasis look without touching what `inverse` means.
      brand: ({ parent }: Context) => ({
        scheme: parent.scheme === 'light' ? 'dark' : 'light',
        children: levels(),
      }),
      inverse: ({ parent }: Context) => ({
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
}
