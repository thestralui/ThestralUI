import { Text, ToggleGroup } from 'thestralui'

export const summary = 'Choose the map layers that should be visible.'
export const variants =
  'Type multiple allows independent selections. Type single makes the items mutually exclusive.'
export const accessibility =
  'Give the group a descriptive name and give each toggle visible text. Users can inspect each item’s pressed state.'

export default function Example() {
  return (
    <ToggleGroup type="multiple" defaultValue={['roads']} aria-label="Map layers">
      <ToggleGroup.Item value="roads" w="auto" px="3">
        <Text>Roads</Text>
      </ToggleGroup.Item>
      <ToggleGroup.Item value="trails" w="auto" px="3">
        <Text>Trails</Text>
      </ToggleGroup.Item>
    </ToggleGroup>
  )
}
