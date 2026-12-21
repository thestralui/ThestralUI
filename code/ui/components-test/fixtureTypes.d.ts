import type { getDefaultThestralUIConfig } from '@thestralui/config-default'
import type { AxeMatchers } from 'vitest-axe/matchers'
import 'vitest'

// Register the default aliases and the media queries used by the test providers.
// NativeMediaLifetime supplies a custom wide query when testing window changes.
type Defaults = ReturnType<typeof getDefaultThestralUIConfig>

declare module '@thestralui/web' {
  interface ThestralUICustomConfig {
    shorthands: Defaults['shorthands']
    media: Defaults['media'] & { wide: { minWidth: number } }
  }
}

// vitest-axe registers its matcher at runtime but declares it on the old Vi namespace.
declare module 'vitest' {
  interface Assertion<T> extends AxeMatchers {}
}
