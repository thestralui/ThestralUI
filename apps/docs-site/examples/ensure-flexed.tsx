import { EnsureFlexed, Text, YStack } from 'thestralui'

export const summary =
  'Let a flex panel fill the available width even when its label is short.'
export const variants =
  'EnsureFlexed is an invisible sizing aid. Put it beside the visible content and bound the panel with maxWidth.'
export const accessibility =
  'The sizing text is hidden from assistive technology. Use a separate visible label for the panel.'

export default function Example() {
  return (
    <YStack
      self="flex-start"
      maxW="100%"
      backgroundColor="background"
      borderWidth={1}
      borderColor="border-color"
      p={12}
    >
      <EnsureFlexed />
      <Text>Trail open</Text>
    </YStack>
  )
}
