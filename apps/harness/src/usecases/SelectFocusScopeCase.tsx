import { type ReactNode, useState } from 'react'
import { Label, View, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'
import { Select } from '../components/Select'

const fruit = ['apple', 'banana', 'orange']
const vegetables = ['carrot', 'broccoli']
const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)

function Options({ values, prefix = 'select' }: { values: string[]; prefix?: string }) {
  return values.map((value) => (
    <Select.Item key={value} testID={prefix + '-' + value} value={value}>
      <Select.ItemText>{label(value)}</Select.ItemText>
      <Select.ItemIndicator />
    </Select.Item>
  ))
}

function FocusSelect({
  name,
  initial = '',
  children,
  lazy,
  small,
  scroll,
  placeholder = 'Select an option',
}: {
  name: string
  initial?: string
  children: ReactNode
  lazy?: boolean
  small?: boolean
  scroll?: boolean
  placeholder?: string
}) {
  const [value, setValue] = useState(initial)
  const id = name + '-select'
  return (
    <Select
      value={value}
      onValueChange={setValue}
      renderValue={label}
      lazyMount={lazy}
      size={small ? 'sm' : undefined}
    >
      <Select.Trigger
        id={id}
        aria-label={label(name) + ' selection'}
        testID={id + '-trigger'}
      >
        <Select.Value placeholder={placeholder} />
        <Select.Icon />
      </Select.Trigger>
      <Select.Content data-testid={id + '-content'}>
        {scroll && <Select.ScrollUpButton />}
        <Select.Viewport testID={id + '-viewport'}>{children}</Select.Viewport>
        {scroll && <Select.ScrollDownButton />}
      </Select.Content>
    </Select>
  )
}

export function SelectFocusScopeCase() {
  return (
    <YStack padding="4" gap="4">
      <YStack gap="2">
        <Label htmlFor="basic-select">Grouped selection</Label>
        <FocusSelect name="basic" scroll>
          <Select.Group>
            <Select.Label>Fruits</Select.Label>
            <Options values={fruit} />
          </Select.Group>
          <Select.Group>
            <Select.Label>Vegetables</Select.Label>
            <Options values={vegetables} />
          </Select.Group>
        </FocusSelect>
      </YStack>
      <YStack gap="2">
        <Label htmlFor="custom-select">Color</Label>
        <FocusSelect name="custom" placeholder="Choose a color">
          <YStack padding="2" gap="2">
            <Select.Item value="red" testID="select-red">
              <XStack gap="2" items="center">
                <View width={20} height={20} borderRadius="2" bg="red" />
                <Select.ItemText>Red</Select.ItemText>
              </XStack>
              <Select.ItemIndicator />
            </Select.Item>
            <Select.Item value="green" testID="select-green">
              <XStack gap="2" items="center">
                <View width={20} height={20} borderRadius="2" bg="green" />
                <Select.ItemText>Green</Select.ItemText>
              </XStack>
              <Select.ItemIndicator />
            </Select.Item>
            <Select.Item value="blue" testID="select-blue">
              <XStack gap="2" items="center">
                <View width={20} height={20} borderRadius="2" bg="blue" />
                <Select.ItemText>Blue</Select.ItemText>
              </XStack>
              <Select.ItemIndicator />
            </Select.Item>
          </YStack>
        </FocusSelect>
      </YStack>
      <YStack gap="2">
        <Label htmlFor="small-select">Size</Label>
        <XStack gap="3" flexWrap="wrap">
          <FocusSelect name="small" small placeholder="Size">
            <Options values={['small', 'medium', 'large']} />
          </FocusSelect>
          <Button testID="external-button">External Button</Button>
        </XStack>
      </YStack>
      <YStack gap="2">
        <Label htmlFor="default-select">Preselected option</Label>
        <FocusSelect name="default" initial="banana" scroll>
          <Select.Group>
            <Select.Label>Options</Select.Label>
            <Options prefix="default-select" values={[...fruit, ...vegetables]} />
          </Select.Group>
        </FocusSelect>
      </YStack>
      <YStack gap="2">
        <Label htmlFor="lazy-select">Deferred options</Label>
        <FocusSelect name="lazy" lazy scroll>
          <Select.Group>
            <Select.Label>Fruits</Select.Label>
            <Options prefix="lazy-select" values={fruit} />
          </Select.Group>
        </FocusSelect>
      </YStack>
    </YStack>
  )
}
