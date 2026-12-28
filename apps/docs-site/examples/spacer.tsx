import { Spacer, Text, XStack } from 'thestralui'

export const summary = 'Reserve a measured gap between two inline pieces of text.'
export const variants =
  'Choose horizontal or vertical to reserve space along just one axis. Size accepts a spacing token or a pixel value.'
export const accessibility =
  'Treat spacers as decorative. Separate the two text labels in the reading order as well as visually.'

export default function Example() {
  return (
    <XStack items="center">
      <Text>Track A</Text>
      <Spacer direction="horizontal" size={24} aria-hidden />
      <Text>Track B</Text>
    </XStack>
  )
}
