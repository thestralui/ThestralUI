import { Button, Popover, Text, YStack } from 'thestralui'

export const summary = 'Keep a short explanation next to the control that opens it.'
export const variants =
  'Choose a placement and an offset on the root, or add Popover.Arrow to mark the anchor.'
export const accessibility =
  'Use a focusable trigger. Give interactive content a name and include a keyboard-accessible close action.'

export default function Example() {
  return (
    <Popover placement="top" offset={8}>
      <Popover.Trigger asChild>
        <Button>Reading time</Button>
      </Popover.Trigger>
      <Popover.Content aria-label="Estimated reading time" p="3">
        <YStack gap="2">
          <Text>About four minutes for this chapter.</Text>
          <Popover.Close asChild>
            <Button size="sm">Got it</Button>
          </Popover.Close>
        </YStack>
      </Popover.Content>
    </Popover>
  )
}
