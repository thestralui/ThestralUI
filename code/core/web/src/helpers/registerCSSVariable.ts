import { createCSSVariable, getVariableValue } from '../createVariable'
import type { Variable, VariableVal } from '../types'

import { registerVariable } from './cssVariables'
export {
  autoVariables,
  mutatedAutoVariables,
  getAutoVariableCSS,
  getMutatedAutoVariableCSS,
  getOrCreateMutatedVariable,
  getOrCreateVariable,
  getVariableGeneration,
  getCSSVariableCacheStats,
} from './cssVariables'

export const registerCSSVariable = (v: Variable | VariableVal) => {
  if (!process.env.THESTRALUI_DID_OUTPUT_CSS) registerVariable(getVariableValue(v), v)
}

export const variableToCSS = (v: Variable, unitless = false) => {
  if (!process.env.THESTRALUI_DID_OUTPUT_CSS) {
    return `--${process.env.THESTRALUI_CSS_VARIABLE_PREFIX || ''}${createCSSVariable(
      v.name,
      false
    )}:${!unitless && typeof v.val === 'number' ? `${v.val}px` : v.val}`
  }
  return ''
}
