import { View } from '../../../styling/types/native-view'
import { styled } from '../../../styling/styled'

/**
 * @summary A view that arranges its children in a horizontal line.
 * @see — Docs https://github.com/roopism/thestralUI
 */
export const XStack = createStack()

function createStack() {
  const Stack = styled(View, {
    flexDirection: 'row',
  })

  Stack.displayName = 'XStack'
  return Stack
}
