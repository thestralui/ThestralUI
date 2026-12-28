import { useState } from 'react'
import { ChevronLeft } from '@thestralui/local-icons'
import { Button, H1, Menu, Paragraph, Text, XStack, YStack } from 'thestralui'
import { CommandRow } from './MenuSubCase'

export function MenuSubLeftCase() {
  const [expanded, expand] = useState(false)
  const [action, record] = useState('None')
  return (
    <YStack p="4" gap="4" margin="auto" maxWidth={800}>
      <YStack gap="2">
        <H1>Send an entry</H1>
        <Paragraph>Move left to choose a destination.</Paragraph>
        <Text id="last-action">Last action: {action}</Text>
        <Text id="submenu-state">Submenu: {expanded ? 'Open' : 'Closed'}</Text>
      </YStack>
      <XStack justifyContent="flex-end" paddingRight="10">
        <Menu placement="bottom-end" allowFlip={false} offset={8}>
          <Menu.Trigger asChild>
            <Button id="menu-trigger">Destination commands</Button>
          </Menu.Trigger>
          <Menu.Portal zIndex={100}>
            <Menu.Content
              id="menu-content"
              minWidth={220}
              p="2"
              bg="background"
              borderWidth={1}
              borderColor="border-color"
            >
              {['Preview', 'Rename'].map((label, i) => (
                <CommandRow
                  key={label}
                  id={`menu-item-${i + 1}`}
                  label={label}
                  choose={record}
                />
              ))}
              <Menu.Sub
                placement="left-start"
                open={expanded}
                onOpenChange={(next) => {
                  expand(next)
                  record(next ? 'Submenu opened' : 'Submenu closed')
                }}
              >
                <Menu.SubTrigger
                  id="submenu-trigger"
                  textValue="Send to"
                  justifyContent="space-between"
                  px={12}
                  py={8}
                  bg="focus:background-hover"
                >
                  <ChevronLeft size={14} color="color-10" />
                  <Menu.ItemTitle>Send to</Menu.ItemTitle>
                </Menu.SubTrigger>
                <Menu.Portal zIndex={200}>
                  <Menu.SubContent
                    id="submenu-content"
                    minWidth={180}
                    p="2"
                    bg="background"
                    borderWidth={1}
                    borderColor="border-color"
                  >
                    {['Drafts', 'Inbox', 'Library'].map((label, i) => (
                      <CommandRow
                        key={label}
                        id={`submenu-item-${i + 1}`}
                        label={label}
                        choose={record}
                      />
                    ))}
                  </Menu.SubContent>
                </Menu.Portal>
              </Menu.Sub>
              {['Save', 'Discard'].map((label, i) => (
                <CommandRow
                  key={label}
                  id={`menu-item-${i + 3}`}
                  label={label}
                  choose={record}
                />
              ))}
            </Menu.Content>
          </Menu.Portal>
        </Menu>
      </XStack>
    </YStack>
  )
}
