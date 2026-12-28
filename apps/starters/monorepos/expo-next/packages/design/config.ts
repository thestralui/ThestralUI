import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI } from 'thestralui'

export const config = createThestralUI({
  ...defaultConfig,
  tokens: {
    ...defaultConfig.tokens,
    width: { ...defaultConfig.tokens.width, full: '100%' },
    space: { ...defaultConfig.tokens.space, gutter: 24 },
  },
  settings: { ...defaultConfig.settings, allowedStyleValues: 'strict' },
})

export default config

type AppConfig = typeof config

declare module 'thestralui' {
  interface ThestralUICustomConfig extends AppConfig {}
}
