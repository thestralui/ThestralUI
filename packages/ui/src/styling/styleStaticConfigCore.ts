import type { StaticConfig, ThestralUIInternalConfig } from './types/types'
import type { createStylePiece } from './style'
import type { StyleStaticConfig } from './styleStaticConfig'
import { partitionStaticStyles } from '../../../core/src/style/resolve/staticConfig'

const styleStaticConfigCache = new WeakMap<
  StaticConfig,
  WeakMap<ThestralUIInternalConfig, { revision: number; value: StyleStaticConfig }>
>()

export function resolveStyleStaticConfig(
  staticConfig: StaticConfig,
  conf: ThestralUIInternalConfig,
  revision: number,
  validStyles: Readonly<Record<string, boolean>>,
  makePiece: typeof createStylePiece
): StyleStaticConfig {
  let configCache = styleStaticConfigCache.get(staticConfig)
  const cached = configCache?.get(conf)
  if (cached?.revision === revision) return cached.value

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

  if (!configCache) {
    configCache = new WeakMap()
    styleStaticConfigCache.set(staticConfig, configCache)
  }
  configCache.set(conf, { revision, value })
  return value
}
