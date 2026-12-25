import type { GetProps } from '@thestralui/web'
import { styled } from '@thestralui/web'

import { SquareFrame } from './Square'
import { withShape } from './withShape'

const CircleFrame = styled(SquareFrame, {
  displayName: 'Circle',
  borderRadius: 100_000_000,
})

export const Circle = withShape(CircleFrame, true)

export type CircleProps = GetProps<typeof Circle>
