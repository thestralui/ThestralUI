import { ContextMenu, Text } from 'thestralui'
import { RecordMenuItems } from './RecordMenuItems'

export function ContextMenuFixture() {
  return (
    <ContextMenu>
      <ContextMenu.Trigger padding="4">
        <Text>Context target</Text>
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content bg="background" p="3">
          <ContextMenu.Arrow />
          <ContextMenu.Preview>
            <Text>Selected record</Text>
          </ContextMenu.Preview>
          <RecordMenuItems context />
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu>
  )
}
