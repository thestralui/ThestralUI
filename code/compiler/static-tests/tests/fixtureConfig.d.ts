import type { defaultConfig } from '@thestralui/config/v6'

// tests/lib/thestralui.config.cjs registers the v6 shorthand table.
declare module '@thestralui/web' {
  interface ThestralUICustomConfig {
    shorthands: typeof defaultConfig.shorthands
  }
}

declare global {
  var __conditionalLoweringActive: boolean | undefined
}
