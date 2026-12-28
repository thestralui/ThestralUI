import { useState } from 'react'
import { Button, Menu, YStack } from 'thestralui'
import { ChevronRight, FilePlus, Settings, Trash2 } from '@thestralui/local-icons'

function CommandRows({ nested = false }: { nested?: boolean }) {
  const labels = nested
    ? ['Create new', 'Delete all']
    : ['Settings', 'Profile', 'Preferences']
  return labels.map((label, i) => {
    const Icon = nested ? [FilePlus, Trash2][i] : i === 0 ? Settings : undefined
    return (
      <Menu.Item
        key={label}
        testID={`${nested ? 'submenu' : 'menu'}-item-${i + 1}`}
        textValue={label}
        px={8}
        py={6}
        borderRadius={4}
        bg="focus:background-hover"
        gap="2"
      >
        {Icon && <Icon size={14} />}
        <Menu.ItemTitle>{label}</Menu.ItemTitle>
      </Menu.Item>
    )
  })
}

export function MenuAccessibilityCase() {
  const [expanded, expand] = useState(false)
  return (
    <YStack p="4" gap="4">
      <Button testID="before-button">Previous control</Button>
      <Menu placement="bottom-start">
        <Menu.Trigger asChild>
          <Button testID="menu-trigger">Account commands</Button>
        </Menu.Trigger>
        <Menu.Portal zIndex={100}>
          <Menu.Content
            testID="menu-content"
            minWidth={200}
            p="2"
            bg="background"
            borderWidth={1}
            borderColor="border-color"
          >
            <CommandRows />
            <Menu.Separator />
            <Menu.Sub placement="right-start" open={expanded} onOpenChange={expand}>
              <Menu.SubTrigger
                testID="submenu-trigger"
                textValue="Actions"
                justifyContent="space-between"
                px={8}
                py={6}
                borderRadius={4}
                bg="focus:background-hover"
              >
                <Menu.ItemTitle>Actions</Menu.ItemTitle>
                <ChevronRight size={12} color="color-10" />
              </Menu.SubTrigger>
              <Menu.Portal zIndex={200}>
                <Menu.SubContent
                  testID="submenu-content"
                  minWidth={160}
                  p="2"
                  bg="background"
                  borderWidth={1}
                  borderColor="border-color"
                >
                  <CommandRows nested />
                </Menu.SubContent>
              </Menu.Portal>
            </Menu.Sub>
          </Menu.Content>
        </Menu.Portal>
      </Menu>
      <Button testID="after-button">Next control</Button>
    </YStack>
  )
}
