import type { Variable } from 'thestralui/styling'

type Token = Pick<Variable<unknown>, 'val' | 'variable'> | number | string | undefined

// jsdom leaves CSS variables unresolved. Font scales can also contain raw values.
export function tokenValue(value: string, tokens: Record<string, Token> | undefined) {
  if (!tokens) throw new Error('Missing scale for rendered value ' + value)
  for (const token of Object.values(tokens)) {
    if (typeof token === 'object' && token.variable === value) return token.val
  }
  const pixels = /^(-?\d+(?:\.\d+)?)px$/.exec(value)
  return pixels ? Number(pixels[1]) : value
}
