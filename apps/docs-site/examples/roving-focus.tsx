import { Text, ToggleGroup } from 'thestralui'

export const summary = 'Move focus between neighboring controls with the arrow keys.'
export const variants =
  'ToggleGroup uses RovingFocusGroup by default. Set orientation to vertical for a column of choices.'
export const accessibility =
  'Tab into the group once, then use the arrow keys. Keep the order of the controls consistent with their visual order.'

export default function Example() {
  return (
    <ToggleGroup
      type="single"
      defaultValue="day"
      disableDeactivation
      aria-label="Schedule view"
    >
      <ToggleGroup.Item value="day" w="auto" px="3">
        <Text>Day</Text>
      </ToggleGroup.Item>
      <ToggleGroup.Item value="week" w="auto" px="3">
        <Text>Week</Text>
      </ToggleGroup.Item>
      <ToggleGroup.Item value="month" w="auto" px="3">
        <Text>Month</Text>
      </ToggleGroup.Item>
    </ToggleGroup>
  )
}
