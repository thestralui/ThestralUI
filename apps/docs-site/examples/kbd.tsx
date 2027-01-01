import { Kbd, Text, XStack, YStack } from 'thestralui'

export const summary =
  'Display a shortcut using the keyboard conventions of the current platform.'
export const variants =
  'Pass a list of keys for a formatted shortcut or text for a literal key.'
export const accessibility =
  'Formatted shortcuts expose the spoken modifier names to screen readers.'

export default function CommandMenuShortcuts() {
  return (
    <YStack gap="3">
      <XStack gap="3" items="center">
        <Text>Open command menu</Text>
        <Kbd keys={['Mod', 'K']} />
      </XStack>
      <XStack gap="3" items="center">
        <Text>Close command menu</Text>
        <Kbd>Escape</Kbd>
      </XStack>
    </YStack>
  )
}
