import type { Variable } from '../config/schema'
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
  tokensParsed: Readonly<Record<string, Readonly<Record<string, Variable>> | undefined>>,
  name: string,
  onAmbiguous?: (category: string) => void
): Variable | undefined => {
  const explicit = qualifiedToken(tokensParsed, name)
  if (explicit) return explicit
  let found: Variable | undefined
  let foundCategory = ''
  for (const category of tokenCategoryOrder) {
    const token = tokensParsed[category]?.[name]
    if (!token) continue
    if (!onAmbiguous) return token
    if (found) {
      onAmbiguous(foundCategory)
      break
    }
    found = token
    foundCategory = category
  }
  return found
}
