import { configRevisionSymbol } from '@thestralui/style-grammar/runtime'
import type { ThestralUIInternalConfig } from '../types'
import type { ConfigRevisionState } from './grammarConfig'

export type ConfigWithRevision = ThestralUIInternalConfig & {
  [configRevisionSymbol]?: ConfigRevisionState
}

export function getConfigRevisionState(
  config: ThestralUIInternalConfig
): ConfigRevisionState {
  return (config as ConfigWithRevision)[configRevisionSymbol]!
}
