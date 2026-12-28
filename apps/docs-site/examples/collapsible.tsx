import { Button, Collapsible, Text } from 'thestralui'

export const summary = 'Reveal a short note without leaving the current task.'
export const variants =
  'Use defaultOpen for an initially visible note or open with onOpenChange to control it.'
export const accessibility =
  'Keep the trigger visible while the content is hidden. Make its label describe what will open.'

export default function Example() {
  return (
    <Collapsible>
      <Collapsible.Trigger asChild>
        <Button variant="outlined">Access notes</Button>
      </Collapsible.Trigger>
      <Collapsible.Content p={12}>
        <Text>Use the east gate before sunrise.</Text>
      </Collapsible.Content>
    </Collapsible>
  )
}
