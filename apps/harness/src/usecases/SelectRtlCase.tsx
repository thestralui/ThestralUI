import { useLayoutEffect, useState } from 'react'
import { Text, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'
import { Select } from '../components/Select'

const items = ['apple', 'banana', 'orange', 'carrot', 'broccoli']
export function SelectRtlCase() {
  const [direction, setDirection] = useState<'rtl' | 'ltr'>('ltr')
  const [selection, select] = useState('banana')
  useLayoutEffect(() => {
    const html = document.documentElement
    const before = html.dir
    html.dir = direction
    return () => {
      html.dir = before
    }
  }, [direction])

  return (
    <YStack gap="4" p="4" items="flex-start">
      <Button
        testID="rtl-toggle"
        onPress={() => setDirection((current) => (current === 'rtl' ? 'ltr' : 'rtl'))}
      >
        Change writing direction
      </Button>
      <Text testID="rtl-status">{direction}</Text>
      <XStack gap="4">
        {['rtl-select', 'rtl-lazy'].map((id) => (
          <Select
            key={id}
            value={selection}
            onValueChange={select}
            lazyMount={id === 'rtl-lazy'}
          >
            <Select.Trigger
              width={220}
              testID={`${id}-trigger`}
              aria-label={
                id === 'rtl-lazy' ? 'Deferred selection' : 'Immediate selection'
              }
            >
              <Select.Value />
              <Select.Icon />
            </Select.Trigger>
            <Select.Content>
              <Select.Viewport testID={`${id}-viewport`}>
                {items.map((value) => (
                  <Select.Item key={value} value={value} testID={'rtl-item-' + value}>
                    <Select.ItemText>{value}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select>
        ))}
      </XStack>
    </YStack>
  )
}
