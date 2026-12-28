import { Checkbox, Label, Text, XStack } from 'thestralui'

export const summary = 'Choose whether a field report should include coordinates.'
export const variants =
  'Use defaultChecked for an initial choice, checked for controlled state, or indeterminate for a mixed selection.'
export const accessibility =
  'Associate the visible label with the checkbox id so clicking the label toggles the choice.'

export default function Example() {
  return (
    <XStack gap={10} items="center">
      <Checkbox id="report-coordinates" defaultChecked>
        <Checkbox.Indicator>
          <Text aria-hidden>✓</Text>
        </Checkbox.Indicator>
      </Checkbox>
      <Label htmlFor="report-coordinates">Include coordinates</Label>
    </XStack>
  )
}
