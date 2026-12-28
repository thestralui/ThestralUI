import { Button, Menu, XStack } from 'thestralui'

export function MenuAsChildPositionCase() {
  const trigger = <Button testID="menu-trigger-button">Actions</Button>
  return (
    <XStack alignItems="center" gap="3">
      <Button testID="reference-button">Reference</Button>
      <Menu placement="bottom-start">
        <Menu.Trigger asChild>{trigger}</Menu.Trigger>
        <Menu.Portal>
          <Menu.Content aria-label="Record actions">
            <Menu.Item textValue="Inspect">
              <Menu.ItemTitle>Inspect</Menu.ItemTitle>
            </Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu>
    </XStack>
  )
}
