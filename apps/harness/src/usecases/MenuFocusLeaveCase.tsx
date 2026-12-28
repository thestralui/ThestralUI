import { useState } from 'react'
import { ChevronRight } from '@thestralui/local-icons'
import { Button, Menu, Text, YStack } from 'thestralui'

const focusColor = 'press:background-press focus:background-hover'

function FocusRow({ id, label }: { id: string; label: string }) {
  return (
    <Menu.Item testID={id} textValue={label} px={8} py={6} bg={focusColor}>
      <Menu.ItemTitle>{label}</Menu.ItemTitle>
    </Menu.Item>
  )
}

export function MenuFocusLeaveCase() {
  const [firstOpen, setFirstOpen] = useState(false)
  return (
    <YStack gap="4" p="4" alignItems="flex-start">
      <Text>Entry actions</Text>
      <Menu placement="bottom-start">
        <Menu.Trigger asChild>
          <Button testID="menu-trigger">Choose action</Button>
        </Menu.Trigger>
        <Menu.Portal zIndex={100}>
          <Menu.Content
            testID="menu-content"
            p="2"
            minWidth={220}
            bg="background"
            borderWidth={1}
            borderColor="border-color"
          >
            <FocusRow id="menu-item-1" label="Rename" />
            {['Sort', 'Export'].map((group, i) => (
              <Menu.Sub
                key={group}
                placement="right-start"
                open={i === 0 ? firstOpen : undefined}
                onOpenChange={i === 0 ? setFirstOpen : undefined}
              >
                <Menu.SubTrigger
                  testID={`submenu-trigger-${i + 1}`}
                  textValue={group}
                  px={8}
                  py={6}
                  bg={focusColor}
                  justifyContent="space-between"
                >
                  <Menu.ItemTitle>{group}</Menu.ItemTitle>
                  <ChevronRight size={14} color="color-10" />
                </Menu.SubTrigger>
                <Menu.Portal zIndex={200}>
                  <Menu.SubContent
                    testID={`submenu-content-${i + 1}`}
                    p="2"
                    minWidth={180}
                    bg="background"
                    borderWidth={1}
                    borderColor="border-color"
                  >
                    {(i === 0 ? ['By date', 'By title'] : ['Plain text']).map(
                      (label, j) => (
                        <FocusRow
                          key={label}
                          id={`submenu-${i + 1}-item-${j + 1}`}
                          label={label}
                        />
                      )
                    )}
                  </Menu.SubContent>
                </Menu.Portal>
              </Menu.Sub>
            ))}
            <FocusRow id="menu-item-3" label="Duplicate" />
            <FocusRow id="menu-item-4" label="Archive" />
          </Menu.Content>
        </Menu.Portal>
      </Menu>
      <YStack testID="outside-area" p="4" marginTop="8" bg="background-hover">
        <Text>Outside the menu</Text>
      </YStack>
    </YStack>
  )
}
