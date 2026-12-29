import type { TokensParsed, Variable } from '../types/types'
import { warnOnce } from '../../runtime/warnOnce'
import { findVariableToken as lookupToken } from '../../../../core/src/style/resolve/variableValue'
export { isUnitlessVariableKey } from '../../../../core/src/style/resolve/variableValue'

const isProd = process.env.NODE_ENV === 'production'

export const findVariableToken = (
  tokens: TokensParsed,
  name: string
): Variable | undefined =>
  lookupToken(
    tokens,
    name,
    !isProd && process.env.NODE_ENV === 'development'
      ? (category) =>
          warnOnce(
            `ambiguous:${name}`,
            `Theme inline value: "${name}" exists in multiple token categories; using "${category}". Rename one of the colliding tokens.`
          )
      : undefined
  )
