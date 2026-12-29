import type { StaticConfig, ThestralUIInternalConfig } from './types/types'
import type { MakeStylePiece } from './style'
import type { StyleStaticConfig } from './styleStaticConfig'
import { partitionStaticStyles } from '../../../core/src/style/resolve/staticConfig'

export function resolveStyleStaticConfig(
  staticConfig: StaticConfig,
  conf: ThestralUIInternalConfig,
  cache: WeakMap<StaticConfig, StyleStaticConfig>,
  validStyles: Readonly<Record<string, boolean>>,
  makePiece: MakeStylePiece
): StyleStaticConfig {
  const cached = cache.get(staticConfig)
  if (cached) return cached

  const normalized = staticConfig.styleFrontend?.normalizeStaticConfig?.(
    staticConfig,
    conf
  )
  const value: StyleStaticConfig = partitionStaticStyles(
    normalized || staticConfig,
    staticConfig,
    conf,
    validStyles,
    makePiece
  )

  cache.set(staticConfig, value)
  return value
}
