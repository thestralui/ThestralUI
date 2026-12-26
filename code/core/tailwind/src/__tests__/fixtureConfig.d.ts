import type { ThestralUIInternalConfig } from '@thestralui/web'
import type { getDefaultThestralUIConfig } from '@thestralui/config-default'

// These fixtures initialize the default config before reading parsed token variables.
export type FixtureTokens = ThestralUIInternalConfig<
  ReturnType<typeof getDefaultThestralUIConfig>['tokens']
>['tokensParsed']
