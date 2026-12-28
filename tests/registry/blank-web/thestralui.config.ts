import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI } from 'thestralui'

// registry items are source-level component definitions and use portable
// longhand styles that do not depend on a consumer's shorthand table.
const config = createThestralUI({
  ...defaultConfig,
  settings: {
    ...defaultConfig.settings,
    onlyAllowShorthands: false,
  },
})

type AppConfig = typeof config

declare module 'thestralui' {
  interface ThestralUICustomConfig extends AppConfig {}
}

export default config
