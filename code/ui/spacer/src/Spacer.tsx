import { styled, View, type SpaceTokens } from '@thestralui/core'

const getSpacerSize = styled.dynamic<SpaceTokens | number | boolean>((size, env) => {
  if (size === false) return { width: 0, height: 0 }
  // a number is px. `true` is the default gap, else a space token key.
  const sizePx =
    typeof size === 'number'
      ? size
      : env.tokens.space[size === true ? '4' : String(size).replace(/^\$/, '')]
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
