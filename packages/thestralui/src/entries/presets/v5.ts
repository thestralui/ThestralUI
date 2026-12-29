import type { Shorthands } from '@thestralui/presets/shorthands/v5'
import { themes } from '@thestralui/themes/v5'
export { themes }
import type { GenericSizing, CreateThestralUIProps } from '../../setup/styling/index'
import { animations } from '../animations/css'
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
} from '@thestralui/presets/v5-base'

export * from '@thestralui/presets/v5-base'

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
