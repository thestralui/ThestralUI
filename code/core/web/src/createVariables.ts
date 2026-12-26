import { isWeb } from '@thestralui/constants'
import { simpleHash } from '@thestralui/helpers'
import { createVariable, isVariable } from './createVariable'
import type { Variable } from './types'

type DeepTokenObject<Val extends string | number = any> = {
  [key: string]: Val | DeepTokenObject<Val>
}

export type DeepVariableObject<A extends DeepTokenObject> = {
  [Key in keyof A]: A[Key] extends string | number
    ? Variable<A[Key]>
    : A[Key] extends DeepTokenObject
      ? DeepVariableObject<A[Key]>
      : never
}

const cache = new WeakMap()

// recursive...

export const createVariables: <A extends DeepTokenObject>(
  tokens: A,
  parentPath?: string,
  isFont?: boolean
) => DeepVariableObject<A> = <A extends DeepTokenObject>(
  tokens: A,
  parentPath = '',
  _isFont = false
): DeepVariableObject<A> => {
  if (cache.has(tokens)) return tokens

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

  cache.set(res, true)
  return res
}
