import type { StaticConfig } from '../types'

export function isThestralUIComponent<A>(comp: A): comp is A & {
  staticConfig: StaticConfig
} {
  const config = (comp as { staticConfig?: StaticConfig } | null | undefined)?.[
    'staticConfig'
  ]
  return Boolean(config)
}
