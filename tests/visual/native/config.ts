import { componentExamples } from '../../../apps/harness/src/usecases/nativeComponentNames'
import { families, schemes } from '../matrix'
import type { Mask } from './compare'
import { nativeCases, type NativeCase } from './roster'
import { wiringCases } from './wiringRoster'

export const sets = {
  native: {
    configurations: ['ios-glass', 'ios-compat', 'android'],
    names: nativeCases,
  },
  components: {
    configurations: ['ios-glass', 'android'],
    names: componentExamples,
  },
  wiring: {
    configurations: ['ios-glass', 'android'],
    names: wiringCases,
  },
  styled: {
    configurations: ['ios', 'android'],
    names: Object.keys(families),
  },
} as const

export const captureCases = (Object.keys(sets) as (keyof typeof sets)[]).flatMap((set) =>
  sets[set].configurations.flatMap((config) =>
    sets[set].names
      .filter(
        (name) =>
          set !== 'wiring' ||
          config === 'android' ||
          (name !== 'NativePopover' && name !== 'NativeToast')
      )
      .flatMap((name) =>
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

// Keep the original capture numbers of distinct full-screen samples.
// Repeated identical frames add no information to the per-channel range.
// A bare host is an exact alternative, never part of the OS range.
const additionalSamples: Record<string, { reference?: number[]; bare?: number[] }> = {
  'wiring/ios-glass/NativeButtons-light': { reference: [1] },
  'wiring/ios-glass/NativeSpinner-dark': {
    reference: [1, 2, 4, 6, 7, 8, 9, 10, 15, 25, 26, 27, 30],
  },
  'wiring/ios-glass/NativeSpinner-light': {
    reference: [1, 2, 3, 5, 7, 9, 10, 12, 13, 15, 21, 23, 32],
    bare: [0, 1, 2, 3, 5, 6, 7, 8, 9, 13, 14, 16, 17, 18],
  },
}
for (const scheme of schemes) {
  for (const control of [
    'NativeDialog',
    'NativeMultiSegments',
    'NativeRange',
    'NativeSnackbar',
    'NativeSwitch',
  ]) {
    additionalSamples[`wiring/ios-glass/${control}-${scheme}`] = { bare: [0] }
  }
  additionalSamples[`wiring/android/NativeSpinner-${scheme}`] = { bare: [0] }
}

export function wiringSamples(path: string) {
  const stem = path.slice(0, -4)
  const samples = additionalSamples[stem]
  return {
    reference: (samples?.reference ?? []).map((n) => `${stem}/reference${n}.png`),
    bare: (samples?.bare ?? []).map((n) => `${stem}/bare${n || ''}.png`),
  }
}

export const supplementalBaselines = captureCases.flatMap(({ config, path }) => {
  const { reference, bare } = wiringSamples(path)
  return [...reference, ...bare].map((sample) => ({ config, path: sample }))
})

// Studio inventories every PNG through this export. Reference samples are
// checked alongside the cases but are never captured or updated by the app.
export const screenshots = [...captureCases, ...supplementalBaselines]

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
