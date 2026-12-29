import { styled } from '../../../styling/styled'
import { YStack } from './y-stack'

/**
 * @summary A view that stacks its children on top of each other.
 * @see — Docs https://github.com/roopism/thestralUI
 */
export const ZStack = createStack()

function createStack() {
  const Stack = styled(
    YStack,
    {
      position: 'relative',
    },
    {
      neverFlatten: true,
      isZStack: true,
    }
  )

  Stack.displayName = 'ZStack'
  return Stack
}
