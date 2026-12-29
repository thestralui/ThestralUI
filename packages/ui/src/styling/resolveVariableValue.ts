import type { ResolveVariableAs, Variable } from './types/types'
import { resolveTokenValue } from '../../../core/src/style/config/tokens'
export { isVariable } from '../../../core/src/style/config/tokens'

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
