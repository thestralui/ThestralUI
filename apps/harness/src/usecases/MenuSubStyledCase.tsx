import { useState } from 'react'
import { ChevronRight } from '@thestralui/local-icons'
import { Button, H1, Menu, Paragraph, styled, Text, YStack } from 'thestralui'
import { CommandRow } from './MenuSubCase'

const MotionPanel = styled(Menu.SubContent, {
  transition: 'quick',
  opacity: '1 enter:0 exit:0',
  x: 'enter:-8px exit:-4px',
  scale: '1 enter:0.96 exit:0.98',
  p: '2',
  minWidth: 180,
  bg: 'background',
  borderColor: 'border-color',
  borderWidth: 1,
  boxShadow: '0 4px 12px shadow-color',
})

export function MenuSubStyledCase() {
  const [visible, setVisible] = useState(false)
  const [action, record] = useState('None')
  return (
    <YStack margin="auto" maxWidth={800} p="4" gap="4">
      <YStack gap="2">
        <H1>Format entry</H1>
        <Paragraph>Choose a format in the animated panel.</Paragraph>
        <Text id="last-action">Last action: {action}</Text>
        <Text id="submenu-state">Submenu: {visible ? 'Open' : 'Closed'}</Text>
      </YStack>
      <YStack alignItems="flex-start">
        <Menu placement="bottom-start" offset={8} allowFlip>
          <Menu.Trigger asChild>
            <Button id="menu-trigger">Entry formats</Button>
          </Menu.Trigger>
          <Menu.Portal zIndex={100}>
            <Menu.Content
              id="menu-content"
              minWidth={220}
              p="2"
              bg="background"
              borderColor="border-color"
              borderWidth={1}
            >
              <CommandRow id="menu-item-1" label="Preview" choose={record} />
              <Menu.Sub
                placement="right-start"
                open={visible}
                onOpenChange={(next) => {
                  setVisible(next)
                  record(next ? 'Submenu opened' : 'Submenu closed')
                }}
              >
                <Menu.SubTrigger
                  id="submenu-trigger"
                  textValue="Format"
                  justifyContent="space-between"
                  px={12}
                  py={8}
                  bg="focus:background-hover"
                >
                  <Menu.ItemTitle>Format</Menu.ItemTitle>
                  <ChevronRight size={14} color="color-10" />
                </Menu.SubTrigger>
                <Menu.Portal zIndex={200}>
                  <MotionPanel id="submenu-content">
                    {['Plain text', 'Rich text'].map((label, i) => (
                      <CommandRow
                        key={label}
                        id={`submenu-item-${i + 1}`}
                        label={label}
                        choose={record}
                      />
                    ))}
                  </MotionPanel>
                </Menu.Portal>
              </Menu.Sub>
              <CommandRow id="menu-item-2" label="Save" choose={record} />
            </Menu.Content>
          </Menu.Portal>
        </Menu>
      </YStack>
    </YStack>
  )
}
