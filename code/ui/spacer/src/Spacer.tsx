import { styled, View, type SpaceTokens } from '@thestralui/core'

const getSpacerSize = styled.dynamic<SpaceTokens | number | boolean>((size, env) => {
  if (size === false) return { width: 0, height: 0 }
  // Parsed token variables carry the value. Raw lengths already express
  // their unit and must reach the platform resolver without a token lookup.
  const sizePx =
    typeof size === 'object' || typeof size === 'number'
      ? size
      : size === true
        ? env.tokens.space['4']
        : (env.tokens.space[String(size).replace(/^\$/, '')] ??
          (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:%|px|rem|em|[dls]?v[hw]|cq[whib])$|^(?:calc|clamp)\(/.test(
            String(size)
          )
            ? size
            : undefined))
  return {
    width: sizePx,
    height: sizePx,
  }
})

export const Spacer = styled(View, {
  displayName: 'Spacer',
  pointerEvents: 'none',
  render: 'span',
  flexShrink: 0,

  variants: {
    size: getSpacerSize,

    direction: {
      // Keep the size independent of direction. A new clause only needs
      // to clear the previous constraint, including when size also changes.
      horizontal: { maxWidth: 'unset', maxHeight: 0 },
      vertical: { maxWidth: 0, maxHeight: 'unset' },
      both: { maxWidth: 'unset', maxHeight: 'unset' },
    },
  } as const,

  defaultVariants: {
    size: true,
  },
})
