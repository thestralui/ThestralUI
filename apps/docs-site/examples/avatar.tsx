import { Avatar, Text, XStack } from 'thestralui'

export const summary = 'Identify a contributor with initials beside their full name.'
export const variants =
  'Use circular for a round frame and size to control its dimensions. Avatar.Fallback can stand in for a missing image.'
export const accessibility =
  'Hide decorative initials from assistive technology when the adjacent text already names the person.'

export default function Example() {
  return (
    <XStack items="center" gap={12}>
      <Avatar circular size={48} aria-hidden>
        <Avatar.Fallback backgroundColor="#315d55" items="center" justify="center">
          <Text color="white" fontWeight="bold">
            AL
          </Text>
        </Avatar.Fallback>
      </Avatar>
      <Text>Ada Lin</Text>
    </XStack>
  )
}
