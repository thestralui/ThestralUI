import { configRevisionSymbol } from '../runtime/grammar'
import type { ThestralUIInternalConfig } from './types/types'
import type { ConfigRevisionState } from './grammarConfig'

export type ConfigWithRevision = ThestralUIInternalConfig & {
  [configRevisionSymbol]?: ConfigRevisionState
}

export function getConfigRevisionState(
  config: ThestralUIInternalConfig
): ConfigRevisionState {
  return (config as ConfigWithRevision)[configRevisionSymbol]!
}
