import type { CreateTokens, PxValue, Variable, ResolveVariableAs } from './schema'
export function isVariable(v: Variable | any): v is Variable {
  return v != null && typeof v === 'object' && v.isVar === true
}

export function resolveTokenValue(
  native: boolean,
  key: string,
  valOrVar: Variable | any,
  resolveValues?: ResolveVariableAs
) {
  if (resolveValues === 'none' || !isVariable(valOrVar)) {
    return valOrVar
  }
  let value
  if (resolveValues === 'value') {
    value = valOrVar.val
  } else {
    const get = 'get' in valOrVar ? valOrVar.get : undefined

    // compound CSS strings cannot contain native dynamic color objects.
    const needsLiteralColor =
      key === 'shadowColor' ||
      key === 'boxShadow' ||
      key === 'textShadow' ||
      key === 'backgroundImage'
    value =
      (!native || !needsLiteralColor) && typeof get === 'function'
        ? get(resolveValues === 'web' ? 'web' : undefined)
        : native
          ? valOrVar.val
          : valOrVar.variable
  }
  // compiler variables can return native literals from a web-built resolver.
  return key === 'lineHeight' && typeof value === 'number' ? `${value}px` : value
}
export type VariableIn<A = any> = Pick<Variable<A>, 'key' | 'name' | 'val'>

// literal "Npx" string values (e.g. "17px") are treated as exact pixel values:
// parsed to the number for native / arithmetic, flagged needsPx so web keeps
// the px unit.
const pxStringRe = /^-?\d*\.?\d+px$/

export const createTokenVariable = <A extends string | number | Variable = any>(
  props: VariableIn<A>,
  skipHash: boolean,
  isWeb: boolean,
  cssPrefix: string,
  simpleHash: (name: string, length: number) => string
): Variable<A> => {
  if (!skipHash && isVariable(props)) return props
  const { key, name, val } = props
  let finalVal: any = val
  let needsPx = false
  if (typeof val === 'string' && pxStringRe.test(val)) {
    finalVal = Number.parseFloat(val)
    needsPx = true
  }
  const cssName = skipHash ? name : simpleHash(name, 40)
  const variable: Variable<A> = {
    isVar: true,
    key,
    name: cssName,
    val: finalVal,
    variable: isWeb ? `var(--${cssPrefix}${cssName})` : '',
  }
  if (needsPx && isWeb) {
    variable.needsPx = true
  }
  return variable
}

export function stringifyVariable(isWeb: boolean, vrble?: any, getValue = false) {
  if (isVariable(vrble)) {
    if (!getValue && isWeb && vrble.variable) {
      return vrble.variable
    }
    // native colors are opaque objects that must reach the renderer unchanged.
    const value = vrble.val
    return !isWeb && value && typeof value === 'object' ? value : `${value}`
  }
  if (!isWeb && vrble && typeof vrble === 'object') {
    return vrble
  }
  return `${vrble ?? ''}`
}

/**
 * Helper function to mark a token value as needing px units.
 * Usage: px(100) creates a token that will become "100px" on web, 100 on native.
 *
 * @param value - The numeric value
 * @returns A special object that indicates this value needs px units
 */
export function px(value: number): PxValue {
  return {
    val: value,
    needsPx: true,
  }
}
export function validateNoTrueTokenKeys(tokens: CreateTokens) {
  for (const category in tokens) {
    const tokenSet = tokens[category]
    if (!tokenSet || typeof tokenSet !== 'object') continue

    if ('true' in tokenSet) {
      throw new Error(
        `tokens.${category}.true is reserved because boolean values select component defaults. Use an explicit token name instead.`
      )
    }
  }
}

export type DeepTokenObject<Val extends string | number = any> = {
  [key: string]: Val | DeepTokenObject<Val>
}

export type DeepVariableObject<A extends DeepTokenObject> = {
  [Key in keyof A]: A[Key] extends string | number
    ? Variable<A[Key]>
    : A[Key] extends DeepTokenObject
      ? DeepVariableObject<A[Key]>
      : never
}

export function buildTokenTree<A extends DeepTokenObject>(
  tokens: A,
  parentPath: string,
  isWeb: boolean,
  simpleHash: (name: string, length: number | 'strict') => string,
  createVariable: <V extends string | number | Variable>(
    input: VariableIn<V>
  ) => Variable<V>,
  createVariables: (tokens: DeepTokenObject, name: string) => unknown
): DeepVariableObject<A> {
  const res: any = {}
  for (const key in tokens) {
    const val = tokens[key]

    if (isVariable(val)) {
      res[key] = val
      continue
    }
    // Dots already serialize as two hyphens. Keep that established spelling
    // and give literal double hyphens a distinct escaped namespace.
    const niceKey =
      isWeb && key.includes('--')
        ? 'key-' + simpleHash(key, 'strict')
        : simpleHash(key, 1000)
    const name =
      parentPath && parentPath !== 't-color' ? `${parentPath}-${niceKey}` : `c-${niceKey}`

    // Handle px() helper objects
    if (
      val &&
      typeof val === 'object' &&
      'needsPx' in val &&
      typeof val.needsPx === 'boolean' &&
      'val' in val &&
      typeof val.val === 'number'
    ) {
      const finalValue = createVariable({
        val: val.val,
        name,
        key,
      })
      // Only set needsPx flag on web platform, avoid on native
      if (isWeb) {
        finalValue.needsPx = val.needsPx
      }
      res[key] = finalValue
      continue
    }

    if (val && typeof val === 'object') {
      // recurse
      res[key] = createVariables(tokens[key] as any, name)
      continue
    }
    res[key] = createVariable({ val, name, key })
  }

  return res
}
