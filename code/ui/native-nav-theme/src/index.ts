import type { ThemeState } from '@thestralui/web'
import {
  getTypography,
  useTypographyOptions,
  type TypographyOptions,
  type TypographyRole,
} from '@thestralui/web/typography'
import { useThemeWithState } from '@thestralui/web/internal-runtime'
import { useMemo } from 'react'

function navigationFont(name: TypographyRole, options: TypographyOptions) {
  const { family: fontFamily, weight: fontWeight } = getTypography(name, options)
  return { fontFamily, fontWeight }
}

type ThemeTokens = Readonly<Record<string, unknown>>

function colorValue(token: unknown) {
  const value = token && typeof token === 'object' && 'val' in token ? token.val : token
  return typeof value === 'string' ? value : undefined
}

export function createNativeNavigationTheme(
  tokens: ThemeTokens,
  scheme: 'light' | 'dark',
  typography: TypographyOptions = {}
) {
  const dark = scheme === 'dark'
  const background = colorValue(tokens.background) ?? (dark ? '#000000' : '#ffffff')
  const text = colorValue(tokens.color) ?? (dark ? '#ffffff' : '#000000')
  const primary =
    colorValue(tokens.accent) ??
    colorValue(tokens['accent-background'] ?? tokens.accentBackground) ??
    (dark ? '#0a84ff' : '#007aff')
  const border =
    colorValue(tokens['border-color'] ?? tokens.borderColor) ??
    (dark ? '#383838' : '#d8d8d8')
  const inactive =
    colorValue(tokens['placeholder-color'] ?? tokens.placeholderColor) ?? text
  const notification = colorValue(tokens['red-10'] ?? tokens.red10) ?? primary
  return {
    dark,
    colors: {
      primary,
      background,
      card: background,
      text,
      border,
      notification,
      inactive,
    },
    fonts: {
      regular: navigationFont('body', typography),
      medium: navigationFont('eyebrow', typography),
      bold: navigationFont('label', typography),
      heavy: navigationFont('title', typography),
    },
  }
}

type NavigationPalette<Color> = {
  colors: {
    primary: Color
    background: Color
    card: Color
    text: Color
    border: Color
    inactive?: Color
  }
}

export function getNativeStackScreenOptions<Color>({ colors }: NavigationPalette<Color>) {
  return {
    headerStyle: { backgroundColor: colors.card },
    headerTintColor: colors.primary,
    headerTitleStyle: { color: colors.text },
    headerLargeStyle: { backgroundColor: colors.card },
    headerLargeTitleStyle: { color: colors.text },
    contentStyle: { backgroundColor: colors.background },
  }
}

export function getTabScreenOptions<Color>({ colors }: NavigationPalette<Color>) {
  return {
    headerStyle: { backgroundColor: colors.card },
    headerTintColor: colors.primary,
    headerTitleStyle: { color: colors.text },
    tabBarStyle: {
      backgroundColor: colors.card,
      borderTopColor: colors.border,
      shadowColor: colors.border,
    },
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.inactive ?? colors.text,
    sceneStyle: { backgroundColor: colors.background },
  }
}

// A scheme change matters even for sparse themes with no tracked color keys.
const subscription = { needsUpdate: () => true }

export function useNativeNavigationTheme() {
  const [tokens, state]: [ThemeTokens, Pick<ThemeState, 'scheme'>] =
    useThemeWithState(subscription)
  const typography = useTypographyOptions()
  const scheme = state.scheme ?? 'light'
  return useMemo(() => {
    const theme = createNativeNavigationTheme(tokens, scheme, typography)
    return {
      theme,
      surfaces: {
        hover:
          colorValue(tokens['background-hover'] ?? tokens.backgroundHover) ??
          theme.colors.border,
        press:
          colorValue(tokens['background-press'] ?? tokens.backgroundPress) ??
          theme.colors.border,
        selected:
          colorValue(tokens['background-active'] ?? tokens.backgroundActive) ??
          theme.colors.card,
      },
      nativeStackScreenOptions: getNativeStackScreenOptions(theme),
      tabScreenOptions: getTabScreenOptions(theme),
    }
  }, [tokens, scheme, typography])
}
