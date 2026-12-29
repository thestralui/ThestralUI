import type { GetProps } from '../../../styling/types/types'
import { styled } from '../../../styling/styled'

import { shapeRadius, SquareFrame } from './square'
import { withShape } from './with-shape'

const CircleFrame = styled(SquareFrame, {
  displayName: 'Circle',
  borderRadius: shapeRadius.circle,
})

export const Circle = withShape(CircleFrame, true)

export type CircleProps = GetProps<typeof Circle>
