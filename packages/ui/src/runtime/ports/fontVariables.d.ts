import type { Variable } from '../../../../core/src/style/config/schema'

export function fontVariables(
  parsedFont: Record<string, unknown>,
  registerCSSVariable: (variable: Variable) => void,
  variableToCSS: (variable: Variable) => string
): string[]
