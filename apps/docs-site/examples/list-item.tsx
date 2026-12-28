import { ListItem, YStack } from 'thestralui'

export const summary = 'Display named route entries with a second line of detail.'
export const variants =
  'Use outlined for a bordered row and size to adjust spacing. The subTitle prop carries the secondary detail.'
export const accessibility =
  'Mark a collection of static entries as a list. For actionable entries, supply a focusable control and describe its action.'

export default function Example() {
  return (
    <YStack role="list" aria-label="Survey routes" gap={6}>
      <ListItem
        role="listitem"
        title="Fern ridge"
        subTitle="4.8 km · woodland"
        variant="outlined"
      />
      <ListItem
        role="listitem"
        title="Sedge basin"
        subTitle="2.1 km · wetland"
        variant="outlined"
      />
    </YStack>
  )
}
