import { useState } from 'react'
import { Button, ContextMenu, YStack } from 'thestralui'

export function ContextMenuControlledCase() {
  const [visible, setVisible] = useState(false)

  return (
    <YStack p="4" gap="4">
      {(['pinned', 'controlled'] as const).map((mode) => (
        <ContextMenu
          key={mode}
          open={mode === 'controlled' && visible}
          onOpenChange={mode === 'controlled' ? setVisible : undefined}
        >
          {mode === 'controlled' && (
            <Button testID="open-button" onPress={() => setVisible(true)}>
              Show commands
            </Button>
          )}
          <ContextMenu.Trigger testID={`${mode}-trigger`} padding="4" borderWidth={1}>
            {mode === 'pinned' ? 'Read-only surface' : 'Command surface'}
          </ContextMenu.Trigger>
          <ContextMenu.Portal zIndex={100}>
            <ContextMenu.Content
              testID={`${mode}-content`}
              padding="2"
              minWidth={160}
              borderWidth={1}
            >
              <ContextMenu.Item testID={`${mode}-item-1`} textValue="One" px={8} py={6}>
                <ContextMenu.ItemTitle>One</ContextMenu.ItemTitle>
              </ContextMenu.Item>
            </ContextMenu.Content>
          </ContextMenu.Portal>
        </ContextMenu>
      ))}
    </YStack>
  )
}
