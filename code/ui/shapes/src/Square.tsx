import { YStack } from '@thestralui/stacks'
import { styled, type GetProps } from '@thestralui/web'

import { getShapeSize } from './getShapeSize'
import { withShape } from './withShape'

// Keep the saturated corners independent of the host radius scale. These
// are the historical maximum radii for each shape, in layout units.
export const shapeRadius = { circle: 100_000_000, circularSquare: 100_000 } as const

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
          borderRadius: shapeRadius.circularSquare,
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
