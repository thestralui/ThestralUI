import type { GetProps } from '@thestralui/web'
import { styled } from '@thestralui/web'

import { shapeRadius, SquareFrame } from './Square'
import { withShape } from './withShape'

const CircleFrame = styled(SquareFrame, {
  displayName: 'Circle',
  borderRadius: shapeRadius.circle,
})

export const Circle = withShape(CircleFrame, true)

export type CircleProps = GetProps<typeof Circle>
