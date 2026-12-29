import { isWeb } from '../runtime/environment'
import { simpleHash } from '@thestralui/core/style/hash'
import { getConfig } from './config'
import { isVariable } from './resolveVariableValue'
export { isVariable } from './resolveVariableValue'
import type { TokenCategories, Variable } from './types/types'
import {
  createTokenVariable,
  stringifyVariable,
  type VariableIn,
} from '@thestralui/core/style/config/tokens'
export { px } from '@thestralui/core/style/config/tokens'

const isProd = process.env.NODE_ENV === 'production'

function constructCSSVariableName(name: string) {
  return `var(--${process.env.THESTRALUI_CSS_VARIABLE_PREFIX || ''}${name})`
}

export const createVariable = <A extends string | number | Variable = any>(
  props: VariableIn<A>,
  skipHash = false
): Variable<A> =>
  createTokenVariable(
    props,
    skipHash,
    isWeb,
    process.env.THESTRALUI_CSS_VARIABLE_PREFIX || '',
    simpleHash
  )
export function variableToString(vrble?: any, getValue = false) {
  return stringifyVariable(isWeb, vrble, getValue)
}

export function getVariable(
  nameOrVariable: Variable | string | any,
  group: TokenCategories = 'size'
) {
  // native opaque colors are values, not token names.
  if (
    nameOrVariable?.dynamic ||
    (!isWeb &&
      nameOrVariable &&
      typeof nameOrVariable === 'object' &&
      !isVariable(nameOrVariable))
  ) {
    return nameOrVariable
  }
  setDidGetVariableValue(true)
  if (isVariable(nameOrVariable)) {
    return variableToString(nameOrVariable)
  }
  const tokens: Partial<Record<TokenCategories, Record<string, Variable<unknown>>>> =
    getConfig().tokensParsed
  return variableToString(tokens[group]?.[nameOrVariable] ?? nameOrVariable)
}

let accessed = false
export const setDidGetVariableValue = (val: boolean) => (accessed = val)
export const didGetVariableValue = () => accessed

export function getVariableValue(v: Variable | any, group?: TokenCategories) {
  if (isVariable(v)) {
    setDidGetVariableValue(true)
    return v.val
  }
  if (group) {
    const tokens: Partial<Record<TokenCategories, Record<string, Variable<unknown>>>> =
      getConfig().tokensParsed
    const token = tokens[group]?.[v]
    if (token) {
      setDidGetVariableValue(true)
      return token.val
    }
  }
  return v
}

// bugfix { space: { 0.5: 10 } } was generating var(--space-0.5) (invalid CSS):
export const createCSSVariable = (nameProp: string, includeVar = true) => {
  if (!isProd && process.env.NODE_ENV === 'development') {
    if (!nameProp || typeof nameProp !== 'string') {
      throw new Error(`createCSSVariable expected string, got: ${nameProp}`)
    }
  }
  const name = simpleHash(nameProp, 60)
  return includeVar ? constructCSSVariableName(name) : name
}
