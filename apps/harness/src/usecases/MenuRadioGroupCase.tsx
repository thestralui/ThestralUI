import { Check } from '@thestralui/local-icons'
import { useState } from 'react'
import { Button, H1, Menu, Text, YStack } from 'thestralui'

export function MenuRadioGroupCase() {
  const [selection, setSelection] = useState({ color: 'blue', count: 0 })
  return (
    <YStack gap="2" testID="menu-radio-group-case">
      <H1 testID="menu-radio-title">Menu RadioGroup</H1>
      <Text testID="menu-radio-selected-value">{`Selected value: ${selection.color}`}</Text>
      <Text testID="menu-radio-change-count">{`Change count: ${selection.count}`}</Text>
      <Menu placement="bottom-start" offset={8} allowFlip>
        <Menu.Trigger asChild>
          <Button testID="menu-radio-trigger">Pick a color</Button>
        </Menu.Trigger>
        <Menu.Portal zIndex={100}>
          <Menu.Content testID="menu-radio-content" bg="background" padding="2">
            <Menu.RadioGroup
              value={selection.color}
              onValueChange={(color) =>
                setSelection((last) => ({ color, count: last.count + 1 }))
              }
            >
              {['Red', 'Green', 'Blue'].map((name) => {
                const value = name.toLowerCase()
                return (
                  <Menu.RadioItem
                    key={value}
                    value={value}
                    testID={`menu-radio-item-${value}`}
                  >
                    <Menu.ItemIndicator>
                      <Check />
                    </Menu.ItemIndicator>
                    <Menu.ItemTitle>{name}</Menu.ItemTitle>
                  </Menu.RadioItem>
                )
              })}
            </Menu.RadioGroup>
          </Menu.Content>
        </Menu.Portal>
      </Menu>
    </YStack>
  )
}
