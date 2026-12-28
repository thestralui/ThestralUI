import type { CreateThestralUIProps } from '@thestralui/web'
import { animations } from './animations-css'
import { createV6Config, type V6Colors } from './v6-base'
import { colors, highContrastThemes } from './v6-preset'

export * from './v6-base'
export {
  colors,
  tokens,
  tailwindColors,
  themes,
  type V6Theme,
  type V6ThemeNames,
  type V6Themes,
} from './v6-preset'

export const defaultConfig = {
  highContrastThemes,
  ...createV6Config(colors satisfies V6Colors),
  animations,
} satisfies CreateThestralUIProps
