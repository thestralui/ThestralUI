import { Input, Label, YStack } from 'thestralui'

export const summary = 'Give a field an accessible name and a larger focus target.'
export const variants =
  'Use htmlFor to associate a visible label with a field id. Set size to align the label with adjacent controls.'
export const accessibility =
  'Clicking the label should move focus to its input. Keep the label visible as the value changes.'

export default function Example() {
  return (
    <YStack gap={4}>
      <Label htmlFor="observer-name">Observer name</Label>
      <Input id="observer-name" defaultValue="Ada Lin" />
    </YStack>
  )
}
