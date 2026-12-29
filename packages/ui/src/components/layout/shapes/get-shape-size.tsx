import { resolveSizing } from '../../../styling/resolveSizing'
import { styled } from '../../../styling/styled'
import { type ComponentSize, type SizeTokens } from '../../../styling/types/types'

type GetSize = ReturnType<typeof styled.dynamic<SizeTokens | number>>

export const getShapeSize: GetSize = styled.dynamic<SizeTokens | number>((size, env) => {
  // a number is px, a string is a size token key (v6: `4` is 16px).
  // without a size the shape fits its content, like any stack.
  const key = typeof size === 'string' ? size.replace(/^\$/, '') : size
  const resolved =
    typeof key === 'number'
      ? key
      : typeof key === 'string' && Object.hasOwn(env.tokens.size, key)
        ? env.tokens.size[key]
        : key === true
          ? resolveSizing(true, env)?.height
          : typeof key === 'string' && Object.hasOwn(env.sizing.sizes, key)
            ? resolveSizing(key as ComponentSize, env)?.square
            : typeof key === 'string' && /^(?:auto|(?:\d*\.)?\d+(?:px|rem|%))$/.test(key)
              ? key
              : undefined
  if (resolved == null) {
    if (process.env.NODE_ENV !== 'production' && typeof size === 'string')
      console.warn(`[ThestralUI] Unknown shape size "${size}".`)
    return
  }
  const width = resolved
  const height = resolved
  return {
    width,
    height,
    minWidth: width,
    maxWidth: width,
    maxHeight: height,
    minHeight: height,
  }
})
