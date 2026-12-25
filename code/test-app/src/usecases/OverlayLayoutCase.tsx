import { DirectionProvider } from '@thestralui/use-direction'
import {
  AlertDialog,
  Button,
  Menu,
  Popover,
  Select,
  Text,
  Tooltip,
  YStack,
} from 'thestralui'

function SelectExample() {
  return (
    <>
      <YStack width={80} testID="narrow">
        <Select native="web" size="xl" defaultValue="one">
          <Select.Group testID="large-select" aria-label="Notification settings">
            <Select.Item value="one">
              <Select.ItemText>Notification preferences</Select.ItemText>
            </Select.Item>
          </Select.Group>
        </Select>
      </YStack>
      <Select multiple native="web" defaultValue={['one']}>
        <Select.Group testID="multiple" aria-label="Available actions">
          <Select.Item value="one">
            <Select.ItemText>Save</Select.ItemText>
          </Select.Item>
        </Select.Group>
      </Select>
      <Select defaultValue="one" open>
        <Select.Trigger testID="trigger" aria-label="Selected action">
          <Select.Value />
          <Select.Icon testID="chevron" />
        </Select.Trigger>
        <Select.Content>
          <Select.Viewport
            size
            testID="viewport"
            aria-label="Choose an action"
            minWidth={280}
          >
            <Select.Group>
              <Select.Item value="one" testID="option">
                <Select.ItemText>Save</Select.ItemText>
                <Select.ItemIndicator testID="check" />
              </Select.Item>
            </Select.Group>
          </Select.Viewport>
        </Select.Content>
      </Select>
    </>
  )
}

export function OverlayLayoutCase() {
  const params = new URLSearchParams(window.location.search)
  const mode = params.get('mode')
  if (mode === 'dom-menu') {
    return (
      <div dir="rtl">
        <Menu.TriggerGroup testID="bar">
          {['File', 'Edit', 'View'].map((title) => (
            <Menu key={title}>
              <Menu.Trigger asChild>
                <Button>{title}</Button>
              </Menu.Trigger>
            </Menu>
          ))}
        </Menu.TriggerGroup>
      </div>
    )
  }
  const dir = mode === 'edge' ? 'ltr' : 'rtl'
  return (
    <DirectionProvider dir={dir}>
      <div dir={dir} style={{ padding: 12 }}>
        {mode === 'alert' ? (
          <AlertDialog open>
            <AlertDialog.Portal>
              <AlertDialog.Content>
                <AlertDialog.Title selectionColor="red">Details</AlertDialog.Title>
                <AlertDialog.Description selectionColor="blue" textAlignVertical="bottom">
                  Saved
                </AlertDialog.Description>
                <AlertDialog.Cancel asChild>
                  <Button>Cancel</Button>
                </AlertDialog.Cancel>
              </AlertDialog.Content>
            </AlertDialog.Portal>
          </AlertDialog>
        ) : mode === 'menu' ? (
          <YStack width={80}>
            <Menu open>
              <Menu.TriggerGroup testID="bar">
                <Menu.Trigger asChild>
                  <Button testID="command">Notification preferences</Button>
                </Menu.Trigger>
              </Menu.TriggerGroup>
              <Menu.Portal>
                <Menu.Content>
                  <Menu.Item testID="first">Details</Menu.Item>
                  <Menu.Item testID="next">Save</Menu.Item>
                </Menu.Content>
              </Menu.Portal>
            </Menu>
          </YStack>
        ) : mode === 'select' ? (
          <YStack width={320}>
            <SelectExample />
          </YStack>
        ) : mode === 'edge' ? (
          <Tooltip open placement="left">
            <Tooltip.Trigger asChild>
              <Button>Save</Button>
            </Tooltip.Trigger>
            <Tooltip.Content testID="surface">
              <Tooltip.Arrow />
              <Text>Details</Text>
            </Tooltip.Content>
          </Tooltip>
        ) : (
          <YStack width={80}>
            <Popover open keepChildrenMounted="lazy">
              <Popover.Trigger asChild>
                <Button>Notification preferences</Button>
              </Popover.Trigger>
              <Popover.Content testID="surface">
                <Popover.Arrow />
                <Text>Details</Text>
                <Popover.Close asChild>
                  <Button>Close</Button>
                </Popover.Close>
              </Popover.Content>
            </Popover>
          </YStack>
        )}
      </div>
    </DirectionProvider>
  )
}
