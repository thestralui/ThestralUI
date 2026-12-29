import type { ThestralUIInternalConfig } from 'thestralui/styling'
import type { getDefaultThestralUIConfig } from '@thestralui/test-config'

// These fixtures initialize the default config before reading parsed token variables.
export type FixtureTokens = ThestralUIInternalConfig<
  ReturnType<typeof getDefaultThestralUIConfig>['tokens']
>['tokensParsed']
