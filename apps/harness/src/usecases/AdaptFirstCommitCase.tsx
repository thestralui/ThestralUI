import { useEffect, useReducer, useState, type DispatchWithoutAction } from 'react'
import { Adapt, Text, YStack } from 'thestralui'
import { Button } from '../components/Button'
import { Select } from '../components/Select'
import { Sheet } from '../components/Sheet'

function CountMount({ increment }: { increment: DispatchWithoutAction }) {
  useEffect(increment, [increment])
  return null
}

export function AdaptFirstCommitCase() {
  const [mountCount, increment] = useReducer((n: number) => n + 1, 0)
  const [selected, select] = useState('apple')
  const [visible, show] = useState(false)
  return (
    <YStack gap="3" padding="3">
      <Text testID="impl-mount-count">{mountCount}</Text>
      <Select value={selected} onValueChange={select} open={visible} onOpenChange={show}>
        <CountMount increment={increment} />
        <Select.Trigger
          testID="open-select"
          aria-label={`Fruit: ${selected}`}
          width={220}
        >
          <Select.Value />
          <Select.Icon />
        </Select.Trigger>
        <Select.Content>
          <Select.Viewport minW={200}>
            <Select.Group>
              <Select.Label testID="select-content-marker">Selection</Select.Label>
              {['apple', 'pear', 'blackberry'].map((value) => (
                <Select.Item testID={`select-option-${value}`} key={value} value={value}>
                  <Select.ItemText>{value}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.Group>
          </Select.Viewport>
        </Select.Content>
        <Adapt when>
          <Sheet modal zIndex={250_000} snapPointsMode="fit" transition="medium">
            <Sheet.Overlay opacity="enter:0 exit:0" bg="shadow-6" />
            <Sheet.Handle bg="color-5" />
            <Sheet.Container testID="sheet-frame" p="3">
              <Sheet.Background borderRadius="6" bg="background" />
              <Sheet.ScrollView>
                <Adapt.Contents />
              </Sheet.ScrollView>
            </Sheet.Container>
          </Sheet>
        </Adapt>
      </Select>
      <Button testID="close-select" onPress={() => show(false)}>
        Close selection
      </Button>
    </YStack>
  )
}
