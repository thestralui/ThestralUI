import type { Shorthands } from '@thestralui/shorthands/v4'
import { themes } from '@thestralui/themes/v5'
import type { GenericSizing, CreateThestralUIProps } from '@thestralui/web'
import { animations } from './animations-css'
import {
  defaultSizing,
  fonts,
  media,
  settings,
  shorthands,
  tokens,
  type V5Fonts,
  type V5Media,
  type V5Settings,
  type V5Themes,
  type V5Tokens,
} from './v5-preset'

export * from './v5-preset'

export type V5DefaultConfig = {
  media: V5Media
  shorthands: Shorthands
  themes: V5Themes
  tokens: V5Tokens
  fonts: V5Fonts
  settings: V5Settings
  sizing: GenericSizing
}

export const defaultConfig: V5DefaultConfig & { animations: typeof animations } = {
  animations,
  media,
  shorthands,
  themes,
  tokens,
  fonts,
  settings: settings satisfies CreateThestralUIProps['settings'],
  sizing: defaultSizing,
}
