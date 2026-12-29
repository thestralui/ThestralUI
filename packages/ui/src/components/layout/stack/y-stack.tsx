import { View } from '../../../styling/types/native-view'
import { styled } from '../../../styling/styled'

/**
 * @summary A view that arranges its children in a vertical line.
 * @see — Docs https://github.com/roopism/thestralUI
 */
export const YStack = createStack()

function createStack() {
  const Stack = styled(View, {
    flexDirection: 'column',
  })

  Stack.displayName = 'YStack'
  return Stack
}
