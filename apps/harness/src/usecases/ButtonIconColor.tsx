import { Search } from '@thestralui/local-icons'
import { Button, ListItem, Theme, YStack } from 'thestralui'

export function ButtonIconColor() {
  return (
    <Theme name="blue">
      <Button aria-label="Find entries" icon={Search} testID="button-themed" />
      <YStack role="list" aria-label="Matching entries" gap="2">
        <ListItem icon={Search} testID="listitem-themed" title="Saved entry" />
      </YStack>
    </Theme>
  )
}
