import { isWeb } from '@thestralui/constants'
import { simpleHash } from '@thestralui/helpers'
import { createVariable } from './createVariable'
import {
  buildTokenTree,
  type DeepVariableObject,
  type DeepTokenObject,
} from './helpers/tokenRules'
export type { DeepVariableObject } from './helpers/tokenRules'

const cache = new WeakMap()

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

  const result = buildTokenTree(
    tokens,
    parentPath,
    isWeb,
    simpleHash,
    createVariable,
    createVariables
  )
  cache.set(result, true)
  return result
}
