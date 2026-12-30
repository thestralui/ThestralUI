import type {
  FrontendClassPlanEntry,
  StyleFrontendConfig,
} from '@thestralui/contracts/styling/syntax'
import { stylePropsAll } from 'thestralui/styling'
import {
  resolveTailwindCandidate,
  resolveTailwindClassName,
} from '@thestralui/tailwind/candidate'
import { composedResolver } from '@thestralui/tailwind/composedResolver'

const nativeBehaviorProps = new Set([
  'container',
  'containerType',
  'group',
  'numberOfLines',
])

function unsupported(property: string) {
  return (
    (!Object.hasOwn(stylePropsAll, property) ||
      !stylePropsAll[property as keyof typeof stylePropsAll]) &&
    !nativeBehaviorProps.has(property)
  )
}

// Color, position and offset parts have no standalone style. Exercise the same
// composer with complete utilities as well as the candidate on its own.
const companions =
  'bg-linear-to-r from-[red] via-[green] to-[blue] ring-2 ring-offset-2 inset-ring-2 inset-shadow-sm shadow-md drop-shadow-sm text-shadow-sm'

export function createNativeCoverageCheck(config: StyleFrontendConfig, native = true) {
  const base: Record<string, unknown> = {}
  for (const name of native ? companions.split(' ') : []) {
    resolveTailwindCandidate(name, config, ([key, value]) => {
      if (key.startsWith('__')) base[key] = value
    })
  }

  return (candidate: string, entries: readonly FrontendClassPlanEntry[]) => {
    const raw = entries.map(([key]) => key).filter(unsupported)
    if (!native) return { raw, invalid: raw[0] }
    const standalone = resolveTailwindClassName(candidate, config)
    const invalid = Object.keys(standalone).find(unsupported)
    if (!raw.length || invalid !== undefined) return { raw, invalid }

    // A misspelled part would silently disappear from the final style. Require
    // evidence that the production composer actually reads each contribution.
    const parts: Record<string, unknown> = { __proto__: null, ...base }
    const unread = new Set(raw)
    for (const [key, value] of entries) {
      if (key.startsWith('__')) parts[key] = value
    }
    const composed = composedResolver(
      new Proxy(parts, {
        get(target, key, receiver) {
          if (typeof key === 'string' && Object.hasOwn(target, key)) unread.delete(key)
          return Reflect.get(target, key, receiver)
        },
      })
    )
    return {
      raw,
      invalid:
        unread.values().next().value ?? Object.keys(composed ?? {}).find(unsupported),
    }
  }
}
