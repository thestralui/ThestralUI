import type { TokensParsed, Variable } from '../types'
import { warnOnce } from './warnOnce'
import { findVariableToken as lookupToken } from './tokenLookup'
export { isUnitlessVariableKey } from './tokenLookup'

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
