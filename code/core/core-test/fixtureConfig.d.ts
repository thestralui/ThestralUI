import type { getDefaultThestralUIConfig } from '@thestralui/config-default'

// The default fixture configuration registers these shorthand keys at runtime.
declare module '@thestralui/web' {
  interface ThestralUICustomConfig {
    shorthands: ReturnType<typeof getDefaultThestralUIConfig>['shorthands']
  }
}
