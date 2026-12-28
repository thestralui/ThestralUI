import { useState } from 'react'
import { Adapt, YStack } from 'thestralui'
import { Select } from '../components/Select'
import { Button } from '../components/Button'
import { ExitSheet, useExitProbe } from '../components/ExitSheet'

const choices = ['apple', 'pear', 'blackberry', 'peach', 'apricot']
export function SelectAdaptSheetUnmountCase() {
  const [open, change] = useExitProbe('__selectSetOpen')
  const [selected, select] = useState(choices[0])
  const dismiss = () => change(false)
  return (
    <YStack items="center" gap="4" p="4">
      <Select open={open} onOpenChange={change} value={selected} onValueChange={select}>
        <Select.Trigger width={220} aria-label="Fitted selection" testID="open-select">
          <Select.Value />
          <Select.Icon />
        </Select.Trigger>
        <Adapt when={true}>
          <ExitSheet dismiss={dismiss} />
        </Adapt>
        <Select.Content>
          <Select.Viewport minW={200}>
            <Select.Group>
              <Select.Label testID="select-content-marker">
                Available selections
              </Select.Label>
              {choices.map((value) => (
                <Select.Item value={value} key={value} testID={'select-option-' + value}>
                  <Select.ItemText>{value}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.Group>
          </Select.Viewport>
        </Select.Content>
      </Select>
      <Button onPress={dismiss} testID="close-select">
        Dismiss selection
      </Button>
    </YStack>
  )
}
