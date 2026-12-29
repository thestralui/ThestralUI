import { lookupToken } from '@thestralui/core/style/config/tokenLookup'
import type { Variable, VariableValGeneric } from '../types/types'
import { getTokens } from '../config'

// technically number | undefined just for compat with the generic VariableVal
type GetTokenBase = Variable | string | number | boolean | undefined | VariableValGeneric

// same-key token resolver: token in, Variable out. Numbers and unknown keys
// (including booleans) pass through unchanged.
const resolveToken = (
  type: 'size' | 'space' | 'radius',
  input: GetTokenBase
): Variable<number> => {
  if (input == null || typeof input === 'number' || typeof input === 'boolean')
    return input as any
  const tokens = getTokens()[type] as Record<string, Variable>
  return lookupToken(tokens, input) as Variable<number>
}

export const getSize = (size: GetTokenBase) => resolveToken('size', size)

export const getSpace = (space: GetTokenBase) => resolveToken('space', space)

export const getRadius = (radius: GetTokenBase) => resolveToken('radius', radius)
