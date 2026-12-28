// a user-authored extension of the shipped v6 recipe tree. the test app keeps
// extra palette names so theme backtracking and nested-color cases exercise the
// public builder instead of a second theme implementation.
import { createThemes, getTheme, levels, tokens, tree } from '@thestralui/themes/builder'

const tint = (
  palette: 'blue' | 'gray' | 'orange' | 'pink' | 'purple' | 'teal',
  max: 2 | 4 = 2
) => ({
  palette,
  treatment: 'tint' as const,
  children: levels(max),
})

const themes = createThemes(
  tokens,
  {
    light: tree.light,
    dark: tree.dark,
    children: {
      ...tree.children,
      blue: tint('blue', 4),
      gray: tint('gray'),
      orange: tint('orange'),
      pink: tint('pink'),
      purple: tint('purple'),
      teal: tint('teal'),
    },
  },
  { getTheme }
)

export type ThestralUIThemes = typeof themes

// production clients hydrate these values from the server-rendered ThestralUI CSS.
export const themeDev: ThestralUIThemes =
  process.env.THESTRALUI_ENVIRONMENT === 'client' && process.env.NODE_ENV === 'production'
    ? ({} as ThestralUIThemes)
    : themes
