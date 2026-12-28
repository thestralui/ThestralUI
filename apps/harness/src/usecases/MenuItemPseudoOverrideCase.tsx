import { type ReactNode } from 'react'
import { Button, Menu, styled, YStack } from 'thestralui'

const states =
  'rgba(0,0,0,0) hover:rgb(0, 0, 255) press:rgb(0, 255, 0) focus:rgb(255, 0, 0)'
const frame = {
  height: 36,
  px: '2',
  gap: '2-5',
  flexDirection: 'row',
  alignItems: 'center',
  borderRadius: '2',
  cursor: 'default',
} as const
const longhand = { ...frame, backgroundColor: states } as const
const shorthand = { ...frame, bg: states } as const
const ColoredCommand = styled(Menu.Item, longhand)

function Palette({ name, children }: { name: string; children: ReactNode }) {
  return (
    <Menu offset={8} placement="bottom-start">
      <Menu.Trigger asChild>
        <Button testID={`${name}-trigger`}>{name} palette</Button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content testID={`${name}-content`}>{children}</Menu.Content>
      </Menu.Portal>
    </Menu>
  )
}

export function MenuItemPseudoOverrideCase() {
  return (
    <YStack p="4" gap="4">
      <Palette name="spread">
        <Menu.Item {...longhand} testID="spread-item">
          <Menu.ItemTitle>Longhand</Menu.ItemTitle>
        </Menu.Item>
      </Palette>
      <Palette name="custom">
        <Menu.Item
          testID="custom-item"
          backgroundColor="hover:rgb(0, 0, 255) press:rgb(0, 255, 0) focus:rgb(255, 0, 0)"
        >
          <Menu.ItemTitle>Direct style</Menu.ItemTitle>
        </Menu.Item>
        <Menu.Item testID="default-item">
          <Menu.ItemTitle>Unstyled</Menu.ItemTitle>
        </Menu.Item>
      </Palette>
      <Palette name="shorthand">
        <Menu.Item {...shorthand} testID="shorthand-item">
          <Menu.ItemTitle>Short form</Menu.ItemTitle>
        </Menu.Item>
      </Palette>
      <Palette name="styled">
        <ColoredCommand testID="styled-item">
          <Menu.ItemTitle>Styled command</Menu.ItemTitle>
        </ColoredCommand>
      </Palette>
    </YStack>
  )
}
