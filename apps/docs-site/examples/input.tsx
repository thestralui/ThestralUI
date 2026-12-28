import { Input, Label, YStack } from 'thestralui'

export const summary = 'Collect a short trail name in a single-line input.'
export const variants =
  'Use size to adjust the field and TextArea for multiline notes. Add readOnly when a value can be selected but should stay fixed.'
export const accessibility =
  'A persistent label names the input even after the user starts typing.'

export default function Example() {
  return (
    <YStack gap={6}>
      <Label htmlFor="trail-name">Trail name</Label>
      <Input id="trail-name" size="md" placeholder="e.g. Juniper pass" />
    </YStack>
  )
}
