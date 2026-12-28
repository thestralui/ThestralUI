import { Separator, Text, YStack } from 'thestralui'

export const summary = 'Separate two groups of information with a themed rule.'
export const variants =
  'The default rule runs horizontally. Set vertical for a separator between adjacent columns.'
export const accessibility =
  'The separator exposes its orientation. Use aria-hidden for a purely decorative rule between already labeled sections.'

export default function Example() {
  return (
    <YStack gap="3" w={180}>
      <Text>Morning session</Text>
      <Separator />
      <Text>Afternoon session</Text>
    </YStack>
  )
}
