import { createThestralUI } from 'thestralui'
import { shorthands } from '@thestralui/presets/shorthands'
import { themes } from '@thestralui/themes'

import { animations } from './animations'
import { fonts } from './fonts'
import { media } from './media'
import { tokens } from './tokens'

const config = createThestralUI({
  defaultFont: 'body',
  animations,
  shouldAddPrefersColorThemes: true,
  shorthands,
  fonts,
  themes,
  tokens,
  media,
})

type AppConfig = typeof config

declare module 'thestralui' {
  interface ThestralUICustomConfig extends AppConfig {}
}

export default config
