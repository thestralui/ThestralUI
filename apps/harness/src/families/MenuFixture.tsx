import { Button, Menu } from 'thestralui'
import { RecordMenuItems } from './RecordMenuItems'

export function MenuFixture() {
  return (
    <Menu>
      <Menu.Trigger asChild>
        <Button>Open</Button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content bg="background" p="3">
          <Menu.Arrow />
          <Menu.ScrollView>
            <RecordMenuItems />
          </Menu.ScrollView>
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  )
}
