import type { shorthands } from '@thestralui/presets/shorthands/v6'

declare module 'thestralui/styling' {
  interface ThestralUICustomConfig {
    shorthands: typeof shorthands
  }
}
