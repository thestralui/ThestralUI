import { Circle, Square, Text, XStack } from 'thestralui'

export const summary = 'Pair geometric marks with labels in a map legend.'
export const variants =
  'Circle and Square share size and color props. Square also accepts circular and transparent.'
export const accessibility =
  'Keep the meaning in visible text. Hide decorative shapes from assistive technology when their labels already explain them.'

export default function Example() {
  return (
    <XStack items="center" gap="2" flexWrap="wrap">
      <Circle size={16} backgroundColor="color" aria-hidden />
      <Text>Stop</Text>
      <Square size={16} borderColor="color" borderWidth={2} aria-hidden />
      <Text>Station</Text>
    </XStack>
  )
}
