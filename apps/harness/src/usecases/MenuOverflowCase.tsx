import { Button, Menu, YStack } from 'thestralui'
import { ScrollableMenuEntries } from './MenuAutoResizeCase'

export function MenuOverflowCase() {
  return (
    <YStack testID="container" height="web:100vh" p="4" justifyContent="flex-end">
      <Menu placement="top-start" allowFlip stayInFrame>
        <Menu.Trigger asChild>
          <Button testID="menu-trigger">Browse above</Button>
        </Menu.Trigger>
        <ScrollableMenuEntries count={30} />
      </Menu>
    </YStack>
  )
}
