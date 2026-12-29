import { resolveFontSizeKey } from '@thestralui/core/typography/size'
import type { FontSizeTokens, FontTokens, Variable } from '../../types/types'
import { getConfig } from '../../config'
import { isVariable } from '../../createVariable'

type GetFontSizeOpts = {
  relativeSize?: number
  font?: FontTokens
}

export const getFontSize = (
  inSize: FontSizeTokens | true | null | undefined,
  opts?: GetFontSizeOpts
): number => {
  const res = getFontSizeVariable(inSize, opts)
  if (isVariable(res)) {
    return +res.val
  }
  return res ? +res : 16
}

export const getFontSizeVariable = (
  inSize: FontSizeTokens | true | null | undefined,
  opts?: GetFontSizeOpts
): FontSizeTokens | Variable<string> | null | undefined => {
  const token = getFontSizeToken(inSize, opts)
  if (!token) {
    return inSize
  }
  const conf = getConfig()
  const font = conf.fontsParsed[opts?.font || conf.defaultFontToken]
  return font?.size[token as string] as Variable<string>
}

export const getFontSizeToken = (
  inSize: FontSizeTokens | true | null | undefined,
  opts?: GetFontSizeOpts
): FontSizeTokens | null => {
  if (typeof inSize === 'number') {
    return null
  }
  const conf = getConfig()
  const font = conf.fontsParsed[opts?.font || conf.defaultFontToken]
  const { token, missing } = resolveFontSizeKey(
    inSize,
    font?.size,
    conf.tokensParsed.size,
    opts?.relativeSize || 0
  )
  if (process.env.NODE_ENV === 'development' && missing) {
    console.warn('No font size found', missing.size, opts, 'in size tokens', missing.keys)
  }
  return token as FontSizeTokens
}
