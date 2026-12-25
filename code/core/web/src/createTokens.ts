import { createVariables } from './createVariables'
import type { CreateTokens, Variable } from './types'

const isProd = process.env.NODE_ENV === 'production'

export function createTokens<T extends CreateTokens>(tokens: T): MakeTokens<T> {
  if (!isProd && process.env.NODE_ENV !== 'production') {
    validateNoTrueTokenKeys(tokens)
  }
  return createVariables(tokens, process.env.THESTRALUI_TOKEN_PREFIX ?? 't') as any
}

function validateNoTrueTokenKeys(tokens: CreateTokens) {
  for (const category in tokens) {
    const tokenSet = tokens[category]
    if (!tokenSet || typeof tokenSet !== 'object') continue

    if ('true' in tokenSet) {
      throw new Error(
        `tokens.${category}.true is reserved because boolean values select component defaults. Use an explicit token name instead.`
      )
    }
  }
}

// Preserve the value of each key, including relative lengths on numeric scales.
// Existing variables pass through and px() wrappers are unwrapped by createVariables.
type NormalizeTokens<A> = {
  [Key in keyof A as Key extends number ? `${Key}` : Key]: A[Key] extends Variable
    ? A[Key]
    : Variable<A[Key] extends { needsPx: boolean; val: infer V } ? V : A[Key]>
}

type MakeTokens<T extends CreateTokens> = {
  [Key in keyof T]: NormalizeTokens<T[Key]>
}
