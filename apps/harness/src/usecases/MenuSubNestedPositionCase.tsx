import { type ReactNode, useState } from 'react'
import { ChevronRight } from '@thestralui/local-icons'
import { Button, Menu, Text, YStack } from 'thestralui'
import { CommandRow } from './MenuSubCase'

function Branch({
  prefix,
  label,
  open,
  onOpenChange,
  zIndex,
  children,
}: {
  prefix: string
  label: string
  open: boolean
  onOpenChange: (open: boolean) => void
  zIndex: number
  children: ReactNode
}) {
  return (
    <Menu.Sub open={open} onOpenChange={onOpenChange}>
      <Menu.SubTrigger
        id={`${prefix}-trigger`}
        textValue={label}
        justifyContent="space-between"
        px={12}
        py={8}
        bg="focus:background-hover"
      >
        <Menu.ItemTitle>{label}</Menu.ItemTitle>
        <ChevronRight size={14} color="color-10" />
      </Menu.SubTrigger>
      <Menu.Portal zIndex={zIndex}>
        <Menu.SubContent
          id={`${prefix}-content`}
          minWidth={180}
          p="2"
          bg="background"
          borderWidth={1}
          borderColor="border-color"
        >
          {children}
        </Menu.SubContent>
      </Menu.Portal>
    </Menu.Sub>
  )
}

export function MenuSubNestedPositionCase() {
  const [section, setSection] = useState(false)
  const [format, setFormat] = useState(false)
  return (
    <YStack p="4" minHeight={600}>
      <YStack alignItems="flex-end" paddingRight={100}>
        <Menu placement="bottom-start" offset={4}>
          <Menu.Trigger asChild>
            <Button id="menu-trigger">Publishing commands</Button>
          </Menu.Trigger>
          <Menu.Portal zIndex={100}>
            <Menu.Content
              id="menu-content"
              minWidth={180}
              p="2"
              bg="background"
              borderWidth={1}
              borderColor="border-color"
            >
              <CommandRow id="item-1" label="Preview" />
              <Branch
                prefix="sub"
                label="Export"
                open={section}
                onOpenChange={setSection}
                zIndex={200}
              >
                <CommandRow id="sub-item-1" label="Print" />
                <Branch
                  prefix="nested"
                  label="Format"
                  open={format}
                  onOpenChange={setFormat}
                  zIndex={300}
                >
                  <CommandRow id="nested-item-1" label="Plain text" />
                  <CommandRow id="nested-item-2" label="Rich text" />
                </Branch>
                <CommandRow id="sub-item-2" label="Download" />
              </Branch>
              <CommandRow id="item-2" label="Close" />
            </Menu.Content>
          </Menu.Portal>
        </Menu>
      </YStack>
      <Text id="sub-state" marginTop="4">
        Sub: {section ? 'open' : 'closed'} | Nested: {format ? 'open' : 'closed'}
      </Text>
    </YStack>
  )
}
