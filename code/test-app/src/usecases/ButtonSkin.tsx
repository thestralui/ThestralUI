import { useState } from 'react'
import {
  Button,
  Checkbox,
  Input,
  ListItem,
  RadioGroup,
  Select,
  Slider,
  Surface,
  Switch,
  Tabs,
  Text,
  ToggleGroup,
  View,
  XStack,
  YStack,
  type GetProps,
} from 'thestralui'

type MarkerProps = { color?: GetProps<typeof View>['backgroundColor']; size?: number }

function LeadingMark({ color, size }: MarkerProps) {
  return (
    <View
      testID="button-skin-leading-icon"
      borderRadius={0}
      backgroundColor={color}
      width={size}
      height={size}
    />
  )
}

function TrailingMark({ color, size }: MarkerProps) {
  return (
    <View
      testID="button-skin-trailing-icon"
      backgroundColor={color}
      width={size}
      height={size}
      borderRadius="1"
    />
  )
}

function RoundMark({ color, size }: MarkerProps) {
  return (
    <View
      testID="button-skin-circle-icon"
      backgroundColor={color}
      width={size}
      height={size}
      borderRadius={1000}
    />
  )
}

function DisabledControls({ onPress }: { onPress: () => void }) {
  return (
    <YStack testID="stroke-surface" bg="background" width={320} items="flex-start">
      <Button variant="soft" onPress={onPress}>
        Explore all
      </Button>
      <Button variant="soft" disabled>
        Unavailable
      </Button>
      <Button variant="outlined" disabled outlineWidth={1} outlineStyle="solid">
        Checkout
      </Button>
      <Checkbox disabled aria-label="Subscribe" />
      <Input disabled aria-label="Address" />
      <RadioGroup aria-label="Delivery">
        <RadioGroup.Item disabled value="pickup" aria-label="Pickup" />
      </RadioGroup>
      <YStack role="list">
        <ListItem disabled variant="outlined" testID="stroke-list-item">
          Details
        </ListItem>
      </YStack>
      <Select defaultValue="North">
        <Select.Trigger disabled aria-label="Region">
          <Select.Value />
        </Select.Trigger>
      </Select>
      <Slider disabled defaultValue={[50]} aria-label="Volume">
        <Slider.Thumb aria-label="Volume" />
      </Slider>
      <ToggleGroup type="single" disabled>
        <ToggleGroup.Item value="pinned" aria-label="Pin" />
      </ToggleGroup>
      <Switch disabled borderWidth={1} aria-label="Updates">
        <Switch.Thumb />
      </Switch>
      <Tabs defaultValue="current">
        <Tabs.List aria-label="Bookings">
          <Tabs.Tab value="current">Current</Tabs.Tab>
          <Tabs.Tab value="upcoming" disabled borderWidth={1}>
            Upcoming
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Content value="current">
          <Text>Booking list</Text>
        </Tabs.Content>
      </Tabs>
      <Surface outlined interactive aria-disabled testID="stroke-panel">
        <Text>Summary</Text>
      </Surface>
    </YStack>
  )
}

function Activation() {
  const [count, setCount] = useState(0)
  const increment = () => setCount((previous) => previous + 1)
  return (
    <>
      <Button testID="button-skin-default" onPress={increment}>
        Apply changes
      </Button>
      <Button testID="button-skin-disabled" onPress={increment} disabled>
        Unavailable
      </Button>
      <Text testID="button-skin-press-count">presses:{count}</Text>
      <DisabledControls onPress={increment} />
    </>
  )
}

function ButtonParts() {
  return (
    <XStack flexWrap="wrap" gap="2">
      <Button icon={LeadingMark} testID="button-skin-leading">
        Leading icon
      </Button>
      <Button iconAfter={TrailingMark} testID="button-skin-trailing">
        Trailing icon
      </Button>
      <Button
        testID="button-skin-circular"
        aria-label="Mark reviewed"
        icon={RoundMark}
        circular
        size="lg"
      />
      <Button testID="button-skin-wide" size="lg" minWidth={180}>
        Wide action
      </Button>
      <Button testID="button-skin-wrapped">Wrapped string text</Button>
      <Button testID="button-skin-explicit">
        <Button.Text testID="button-skin-explicit-text">Explicit text part</Button.Text>
      </Button>
    </XStack>
  )
}

function NestedActivation() {
  const [parent, setParent] = useState(0)
  const [child, setChild] = useState(0)
  return (
    <>
      <XStack gap="2">
        <Button testID="button-skin-nested-before">Previous action</Button>
        <Button
          testID="button-skin-nested-outer"
          onPress={() => setParent((value) => value + 1)}
        >
          Record
          <Button
            testID="button-skin-nested-inner"
            onPress={() => setChild((value) => value + 1)}
          >
            Details
          </Button>
        </Button>
        <Button testID="button-skin-nested-after">Next action</Button>
      </XStack>
      <Text testID="button-skin-nested-inner-presses">inner:{child}</Text>
      <Text testID="button-skin-nested-outer-presses">outer:{parent}</Text>
    </>
  )
}

export function ButtonSkin() {
  return (
    <YStack gap="3">
      <Activation />
      <ButtonParts />
      <NestedActivation />
      <XStack flexWrap="wrap">
        {(
          [
            'filled',
            'tinted',
            'bordered',
            'plain',
            'text',
            'destructive',
            'glass',
          ] as const
        ).map((variant) => (
          <Button key={variant} variant={variant} testID={`variant-${variant}`}>
            {variant}
          </Button>
        ))}
        <View testID="variant-red" bg="red-600" width={8} height={8} />
      </XStack>
    </YStack>
  )
}
