import { createStyledHOC } from '../../../styling/createStyledHOC'
import { isWeb } from '../../../runtime/environment'
import { getVariableValue } from '../../../styling/createVariable'
import { html } from '../../../styling/html/html'
import { styled } from '../../../styling/styled'
import { type GetProps, type SpaceTokens } from '../../../styling/types/types'
import { View } from '../../../styling/View'

const getSpacerSize = styled.dynamic<SpaceTokens | number | boolean>((size, env) => {
  if (size === false) return { width: 0, height: 0 }
  // Parsed token variables carry the value. Raw lengths already express
  // their unit and must reach the platform resolver without a token lookup.
  const sizePx =
    typeof size === 'object' || typeof size === 'number'
      ? size
      : size === true
        ? (env.tokens.space.true ??
          env.tokens.space['4'] ??
          Object.values(env.tokens.space).find(
            (token) => Number.parseFloat(getVariableValue(token)) > 0
          ))
        : (env.tokens.space[String(size).replace(/^\$?(?:space\.)?/, '')] ??
          (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:%|px|rem|em|[dls]?v[hw]|cq[whib])$|^(?:calc|clamp)\(/.test(
            String(size)
          )
            ? size
            : undefined))
  const length = getVariableValue(sizePx)
  // Relative tokens keep their unit until the platform resolves the
  // length. Preserve that unit for positive gaps, but never emit a
  // negative width or height for overlap tokens.
  const negative =
    typeof length === 'number'
      ? length < 0
      : typeof length === 'string' && length[0] === '-'
  const dimension = negative ? 0 : sizePx
  return {
    width: dimension,
    height: dimension,
  }
})

const SpacerFrame = styled(View, {
  displayName: 'Spacer',
  ...(isWeb && { display: 'inline-flex' as const }),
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

export const Spacer = createStyledHOC(SpacerFrame, function Spacer(propsIn, ref) {
  const props: GetProps<typeof SpacerFrame> = propsIn
  return (
    <SpacerFrame
      render={isWeb ? <html.span /> : undefined}
      pointerEvents={props.children == null ? 'none' : isWeb ? 'auto' : 'box-none'}
      {...props}
      ref={ref}
    />
  )
})
