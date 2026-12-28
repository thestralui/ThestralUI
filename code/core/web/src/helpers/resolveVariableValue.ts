import type { ResolveVariableAs, Variable } from '../types'
import { resolveTokenValue } from './tokenRules'
export { isVariable } from './tokenRules'

export function resolveVariableValue(
  key: string,
  valOrVar: Variable | any,
  resolveValues?: ResolveVariableAs
) {
  return resolveTokenValue(
    process.env.THESTRALUI_TARGET === 'native',
    key,
    valOrVar,
    resolveValues
  )
}
