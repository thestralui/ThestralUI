import { Checkbox, Fieldset, Label, Text, XStack } from 'thestralui'

export const summary = 'Group related map-layer controls under a shared legend.'
export const variants =
  'Use the horizontal variant to place related fields side by side when there is enough room.'
export const accessibility =
  'A legend gives the group its accessible name. Each field still needs its own label.'

export default function Example() {
  return (
    <Fieldset gap={8}>
      <Text render="legend" fontWeight="bold">
        Map layers
      </Text>
      <XStack gap={8} items="center">
        <Checkbox id="layer-trails" defaultChecked>
          <Checkbox.Indicator>
            <Text aria-hidden>✓</Text>
          </Checkbox.Indicator>
        </Checkbox>
        <Label htmlFor="layer-trails">Trails</Label>
      </XStack>
      <XStack gap={8} items="center">
        <Checkbox id="layer-shelters">
          <Checkbox.Indicator>
            <Text aria-hidden>✓</Text>
          </Checkbox.Indicator>
        </Checkbox>
        <Label htmlFor="layer-shelters">Shelters</Label>
      </XStack>
    </Fieldset>
  )
}
