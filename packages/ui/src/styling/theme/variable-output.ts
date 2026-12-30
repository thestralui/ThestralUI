import type { Variable, VariableVal } from '../types/types'

export let registerCSSVariable: (v: Variable | VariableVal) => void

export let variableToCSS: (v: Variable, unitless?: boolean) => string

export function bindStylingThemeVariableOutput(host: {
  registerCSSVariable: typeof registerCSSVariable
  variableToCSS: typeof variableToCSS
}) {
  ;({ registerCSSVariable, variableToCSS } = host)
}
