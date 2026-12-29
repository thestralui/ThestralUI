import type { Variable } from '../../../../core/src/style/config/schema'

export function fontVariables(
  parsedFont: Record<string, unknown>,
  registerCSSVariable: (variable: Variable) => void,
  variableToCSS: (variable: Variable) => string
) {
  if (!process.env.THESTRALUI_DID_OUTPUT_CSS) {
    const response: string[] = []

    for (const fkey in parsedFont) {
      if (fkey === 'face') continue
      if (fkey === 'family') {
        const val = parsedFont[fkey] as Variable
        registerCSSVariable(val)
        response.push(variableToCSS(val))
      } else {
        const values = parsedFont[fkey] as Record<string, Variable | string>
        for (const fskey in values) {
          const fval = values[fskey]
          // Theme references do not register font variables.
          if (typeof fval === 'string') continue
          registerCSSVariable(fval)
          response.push(variableToCSS(fval))
        }
      }
    }
    return response
  }
  return []
}
