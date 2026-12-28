import { useEffect, useRef, useState } from 'react'
import { Adapt, Button, Select, Sheet, Text, YStack } from 'thestralui'

const fruit = ['Apple', 'Pear', 'Blackberry', 'Peach', 'Apricot']
function Picker({ id }: { id: string }) {
  const [value, choose] = useState('apple')
  return (
    <Select
      value={value}
      onValueChange={choose}
      zIndex={200000}
      disablePreventBodyScroll
      renderValue={(v) => fruit.find((name) => name.toLowerCase() === v)}
    >
      <Select.Trigger
        testID={`${id}-trigger`}
        aria-label={`${id}-trigger`}
        maxWidth={220}
      >
        <Select.Value placeholder="Select a fruit" />
        <Select.Icon />
      </Select.Trigger>
      <Adapt when>
        <Sheet modal dismissOnSnapToBottom transition="medium">
          <Sheet.Overlay bg="shadow-color" transition="lazy" opacity="enter:0 exit:0" />
          <Sheet.Container>
            <Sheet.Background />
            <Sheet.ScrollView>
              <Adapt.Contents />
            </Sheet.ScrollView>
          </Sheet.Container>
        </Sheet>
      </Adapt>
      <Select.Content>
        <Select.Viewport minWidth={200}>
          <Select.Group aria-label="Fruits">
            <Select.Label>Fruits</Select.Label>
            {fruit.map((label) => {
              const key = label.toLowerCase()
              return (
                <Select.Item key={key} value={key} testID={`${id}-option-${key}`}>
                  <Select.ItemText>{label}</Select.ItemText>
                  <Select.ItemIndicator />
                </Select.Item>
              )
            })}
          </Select.Group>
        </Select.Viewport>
      </Select.Content>
    </Select>
  )
}
export function SelectRemount() {
  const [mounted, show] = useState(true)
  const [revision, update] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <YStack gap="3" padding="4">
      <Button testID="toggle-mount-button" onPress={() => show(!mounted)}>
        {mounted ? 'Unmount' : 'Mount'}
      </Button>
      <Button
        testID="remount-button"
        onPress={() => {
          clearTimeout(timer.current)
          show(false)
          timer.current = setTimeout(() => {
            update((n) => n + 1)
            show(true)
          }, 100)
        }}
      >
        Remount
      </Button>
      {mounted && (
        <YStack key={revision} gap="2">
          <Picker id="select-remount-test" />
          <Picker id="select-remount-test-2" />
        </YStack>
      )}
      <Text>{mounted ? `Mounted (key: ${revision})` : 'Unmounted'}</Text>
    </YStack>
  )
}
