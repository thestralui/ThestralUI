import { Button, Menu, YStack } from 'thestralui'
import { ScrollableMenuEntries } from './MenuAutoResizeCase'

export function MenuBottomCase() {
  return (
    <YStack testID="container" height="web:100vh" paddingTop="8" alignItems="center">
      <Menu placement="bottom-start" allowFlip={false} stayInFrame>
        <Menu.Trigger asChild>
          <Button testID="menu-trigger">Browse below</Button>
        </Menu.Trigger>
        <ScrollableMenuEntries count={20} />
      </Menu>
    </YStack>
  )
}
