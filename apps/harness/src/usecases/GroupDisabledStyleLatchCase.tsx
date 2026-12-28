import { useState } from 'react'
import { Button, styled, Text, View, XStack, YStack } from 'thestralui'

const Pad = styled(View, { borderRadius: 32, borderWidth: 1, width: 64, height: 64 })
const base = 'rgb(27, 122, 61) disabled:rgb(217, 215, 210)'
const press = 'rgb(27, 122, 61) press:rgb(15, 80, 38) disabled:rgb(217, 215, 210)'

export function GroupDisabledStyleLatchCase() {
  const [disabled, change] = useState(false)
  return (
    <YStack gap="3">
      <XStack gap="2">
        {(
          [
            ['group-disabled-btn', base],
            ['group-disabled-press-btn', press],
          ] as const
        ).map(([id, color]) => (
          <Pad
            testID={id}
            group
            key={id}
            transition={{ preset: 'quick', properties: 'backgroundColor, borderColor' }}
            disabled={disabled}
            onPress={() => change(true)}
            backgroundColor={color}
            borderColor={color}
          />
        ))}
      </XStack>
      <Text testID="group-disabled-state">{disabled ? 'disabled' : 'enabled'}</Text>
      <Button testID="group-disabled-toggle" onPress={() => change(!disabled)}>
        Toggle disabled
      </Button>
    </YStack>
  )
}
