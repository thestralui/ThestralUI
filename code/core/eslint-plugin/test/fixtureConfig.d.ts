import type { shorthands } from '@thestralui/shorthands/v6'

declare module '@thestralui/web' {
  interface ThestralUICustomConfig {
    shorthands: typeof shorthands
  }
}
