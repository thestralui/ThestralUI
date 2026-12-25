import type { TokensParsed, Variable } from '../types'
import { warnOnce } from './warnOnce'

const isProd = process.env.NODE_ENV === 'production'

const unitlessSuffixes = [
  'opacity',
  'scale',
  'zindex',
  'weight',
  'flex',
  'grow',
  'shrink',
  'ratio',
  'elevation',
]

export const isUnitlessVariableKey = (key: string): boolean => {
  const lower = key.toLowerCase()
  return unitlessSuffixes.some((suffix) => lower.endsWith(suffix))
}

const tokenCategoryOrder = ['color', 'space', 'size', 'radius', 'zIndex'] as const

export function qualifiedToken(
  tokens: Readonly<Record<string, Readonly<Record<string, Variable>> | undefined>>,
  name: string
): Variable | undefined {
  const dot = name.indexOf('.')
  if (dot <= 0) return
  const category = name.slice(0, dot)
  if (!Object.hasOwn(tokens, category)) return
  const scale = tokens[category]
  const key = name.slice(dot + 1)
  return scale && Object.hasOwn(scale, key) ? scale[key] : undefined
}

export const findVariableToken = (
  tokensParsed: TokensParsed,
  name: string
): Variable | undefined => {
  const explicit = qualifiedToken(tokensParsed, name)
  if (explicit) return explicit
  if (!isProd && process.env.NODE_ENV === 'development') {
    let found: Variable | undefined
    let foundCategory: string | undefined
    for (const category of tokenCategoryOrder) {
      const token = tokensParsed[category]?.[name] as Variable | undefined
      if (!token) continue
      if (!found) {
        found = token
        foundCategory = category
      } else {
        warnOnce(
          `ambiguous:${name}`,
          `Theme inline value: "${name}" exists in multiple token categories; using "${foundCategory}". Rename one of the colliding tokens.`
        )
        break
      }
    }
    return found
  }
  for (const category of tokenCategoryOrder) {
    const token = tokensParsed[category]?.[name] as Variable | undefined
    if (token) return token
  }
}
