import type { getDefaultThestralUIConfig } from '@thestralui/test-config'

// The default fixture configuration registers these shorthand keys at runtime.
declare module 'thestralui' {
  interface ThestralUICustomConfig {
    shorthands: ReturnType<typeof getDefaultThestralUIConfig>['shorthands']
  }
}
