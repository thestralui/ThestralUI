import type { Variable } from '@thestralui/core/style/config/schema'

export let fontVariables: (
  parsedFont: Record<string, unknown>,
  registerCSSVariable: (variable: Variable) => void,
  variableToCSS: (variable: Variable) => string
) => string[]

export function bindFontVariables(host: { fontVariables: typeof fontVariables }) {
  ;({ fontVariables } = host)
}
