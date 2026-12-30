import {
  createCSSVariable,
  getVariableValue,
} from '@thestralui/ui/styling/createVariable'
import type { Variable, VariableVal } from '@thestralui/ui/styling/types/types'

import { registerVariable } from '@thestralui/web/styling/variables'
export {
  autoVariables,
  mutatedAutoVariables,
  getAutoVariableCSS,
  getMutatedAutoVariableCSS,
  getOrCreateMutatedVariable,
  getOrCreateVariable,
  getVariableGeneration,
  getCSSVariableCacheStats,
} from '@thestralui/web/styling/variables'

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
