import { useState } from 'react'
import { ChevronRight } from '@thestralui/local-icons'
import { Button, H1, Menu, Paragraph, Text, YStack } from 'thestralui'

export function CommandRow({
  id,
  label,
  choose,
}: {
  id: string
  label: string
  choose?: (name: string) => void
}) {
  return (
    <Menu.Item
      id={id}
      textValue={label}
      px={12}
      py={8}
      borderRadius={4}
      bg="focus:background-hover"
      onSelect={() => choose?.(`${label} selected`)}
    >
      <Menu.ItemTitle>{label}</Menu.ItemTitle>
    </Menu.Item>
  )
}

function DirectionTrigger({ nested = false }: { nested?: boolean }) {
  const label = nested ? 'Format' : 'Organize'
  return (
    <Menu.SubTrigger
      id={nested ? 'nested-submenu-trigger' : 'submenu-trigger'}
      textValue={label}
      px={12}
      py={8}
      borderRadius={4}
      bg="focus:background-hover"
      justifyContent="space-between"
    >
      <Menu.ItemTitle>{label}</Menu.ItemTitle>
      <ChevronRight size={14} color="color-10" />
    </Menu.SubTrigger>
  )
}

export function MenuSubCase() {
  const [open, setOpen] = useState(false)
  const [nested, setNested] = useState(false)
  const [last, choose] = useState('None')
  return (
    <YStack p="4" gap="4" maxWidth={800} margin="auto">
      <YStack gap="2">
        <H1>Organize entries</H1>
        <Paragraph>Move diagonally from a command to its options.</Paragraph>
        <Text id="last-action">Last action: {last}</Text>
        <Text id="submenu-state">Submenu: {open ? 'Open' : 'Closed'}</Text>
      </YStack>
      <YStack alignItems="flex-start">
        <Menu placement="bottom-start" allowFlip offset={8}>
          <Menu.Trigger asChild>
            <Button id="menu-trigger">Entry commands</Button>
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
              {['Pin', 'Rename'].map((label, i) => (
                <CommandRow
                  key={label}
                  id={`menu-item-${i + 1}`}
                  label={label}
                  choose={choose}
                />
              ))}
              <Menu.Sub
                placement="right-start"
                open={open}
                onOpenChange={(next) => {
                  setOpen(next)
                  choose(next ? 'Submenu opened' : 'Submenu closed')
                }}
              >
                <DirectionTrigger />
                <Menu.Portal zIndex={200}>
                  <Menu.SubContent
                    id="submenu-content"
                    minWidth={180}
                    p="2"
                    bg="background"
                    borderWidth={1}
                    borderColor="border-color"
                  >
                    {['Move', 'Copy'].map((label, i) => (
                      <CommandRow
                        key={label}
                        id={`submenu-item-${i + 1}`}
                        label={label}
                        choose={choose}
                      />
                    ))}
                    <Menu.Sub
                      placement="right-start"
                      open={nested}
                      onOpenChange={(next) => {
                        setNested(next)
                        choose(next ? 'Nested submenu opened' : 'Nested submenu closed')
                      }}
                    >
                      <DirectionTrigger nested />
                      <Menu.Portal zIndex={300}>
                        <Menu.SubContent
                          id="nested-submenu-content"
                          minWidth={160}
                          p="2"
                          bg="background"
                          borderWidth={1}
                          borderColor="border-color"
                        >
                          {['Plain', 'Rich'].map((label, i) => (
                            <CommandRow
                              key={label}
                              id={`nested-submenu-item-${i + 1}`}
                              label={label}
                              choose={choose}
                            />
                          ))}
                        </Menu.SubContent>
                      </Menu.Portal>
                    </Menu.Sub>
                  </Menu.SubContent>
                </Menu.Portal>
              </Menu.Sub>
              {['Bookmark', 'Archive'].map((label, i) => (
                <CommandRow
                  key={label}
                  id={`menu-item-${i + 3}`}
                  label={label}
                  choose={choose}
                />
              ))}
            </Menu.Content>
          </Menu.Portal>
        </Menu>
      </YStack>
    </YStack>
  )
}
