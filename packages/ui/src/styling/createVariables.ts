import { isWeb } from '../runtime/environment'
import { simpleHash } from '@thestralui/core/style/hash'
import { createVariable } from './createVariable'
import {
  buildTokenTree,
  type DeepVariableObject,
  type DeepTokenObject,
} from '@thestralui/core/style/config/tokens'
export type { DeepVariableObject } from '@thestralui/core/style/config/tokens'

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
