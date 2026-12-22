import { families, schemes } from '../matrix'
import type { Mask } from './compare'
import { nativeCases, type NativeCase } from './roster'

export const sets = {
  native: {
    configurations: ['ios-glass', 'ios-compat', 'android'],
    names: nativeCases,
  },
  styled: {
    configurations: ['ios', 'android'],
    names: Object.keys(families),
  },
} as const

export const screenshots = (Object.keys(sets) as (keyof typeof sets)[]).flatMap((set) =>
  sets[set].configurations.flatMap((config) =>
    sets[set].names.flatMap((name) =>
      schemes.map((scheme) => ({
        set,
        config,
        scheme,
        name,
        path: `${set}/${config}/${name}-${scheme}.png`,
      }))
    )
  )
)

const iPhone17 = { width: 1206, height: 2622 }
export const dimensions = {
  ios: iPhone17,
  'ios-glass': iPhone17,
  'ios-compat': iPhone17,
  android: { width: 1080, height: 2400 },
}

type Config = keyof typeof dimensions

// Readiness is checked at capture time. Compare the entire image, including
// system bars, insertion points and all MapKit labels.
export const maskRules: readonly {
  configurations: Config[]
  control?: NativeCase
  mask: Mask
}[] = []

export function masksFor(config: Config, name: string) {
  return maskRules
    .filter(
      (rule) =>
        rule.configurations.includes(config) && (!rule.control || rule.control === name)
    )
    .map((rule) => rule.mask)
}
