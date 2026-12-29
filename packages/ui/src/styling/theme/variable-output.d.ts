import type { Variable, VariableVal } from '../types/types'
export function registerCSSVariable(v: Variable | VariableVal): void
export function variableToCSS(v: Variable, unitless?: boolean): string
