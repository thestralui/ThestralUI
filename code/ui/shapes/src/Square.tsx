import { YStack } from '@thestralui/stacks'
import { styled, type GetProps } from '@thestralui/web'

import { getShapeSize } from './getShapeSize'
import { withShape } from './withShape'

export const SquareFrame = styled(
  YStack,
  {
    displayName: 'Square',
    alignItems: 'center',
    justifyContent: 'center',

    variants: {
      size: getShapeSize,

      // shape modifiers formerly inherited from ThemeableStack (now removed).
      circular: {
        true: {
          borderRadius: 100_000,
        },
      },

      transparent: {
        true: {
          backgroundColor: 'transparent',
        },
      },
    } as const,
  },
  {
    memo: true,
  }
)

export type SquareProps = GetProps<typeof SquareFrame>

export const Square = withShape(SquareFrame, false)
