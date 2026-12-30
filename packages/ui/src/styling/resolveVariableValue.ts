import type { ResolveVariableAs, Variable } from './types/types'
import { resolveTokenValue } from '@thestralui/core/style/config/tokens'
export { isVariable } from '@thestralui/core/style/config/tokens'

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
