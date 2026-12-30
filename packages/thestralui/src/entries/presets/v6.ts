import type { CreateThestralUIProps } from '../../setup/styling/index'
import { animations } from '../animations/css'
import { createV6Config, type V6Colors } from '@thestralui/presets/create-v6'
import { colors, highContrastThemes } from '@thestralui/presets/v6'

export * from '@thestralui/presets/create-v6'
export {
  colors,
  tokens,
  tailwindColors,
  themes,
  type V6Theme,
  type V6ThemeNames,
  type V6Themes,
} from '@thestralui/presets/v6'

export const defaultConfig = {
  highContrastThemes,
  ...createV6Config(colors satisfies V6Colors),
  animations,
} satisfies CreateThestralUIProps
