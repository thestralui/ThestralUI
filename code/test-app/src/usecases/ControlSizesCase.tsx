import { isAndroid, isWeb } from '@thestralui/constants'
import { ChevronRight } from '@thestralui/local-icons'
import {
  Avatar,
  Button,
  Checkbox,
  FontLanguage,
  Input,
  Label,
  ListItem,
  Paragraph,
  RadioGroup,
  Select,
  Slider,
  Square,
  Switch,
  Tabs,
  ToggleGroup,
  XStack,
  YStack,
} from 'thestralui'

export const CONTROL_SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const
type Size = (typeof CONTROL_SIZES)[number]
function SizeSamples({ size }: { size?: Size }) {
  const name = size ?? 'default'
  const id = (control: string) => `sizes-${control}-${name}`
  return (
    <XStack gap="3" items="center" flexWrap="wrap">
      <Paragraph width={60}>{name}</Paragraph>
      <Button testID={id('button')} icon={ChevronRight} size={size}>
        Button
      </Button>
      <Input
        size={size}
        defaultValue="Input"
        testID={id('input')}
        aria-label={`Input ${name}`}
      />
      <Select defaultValue="one" size={size}>
        <Select.Trigger width={160} testID={id('select')} aria-label={`Select ${name}`}>
          <Select.Value />
        </Select.Trigger>
        <Select.Content>
          <Select.Viewport>
            <Select.Item value="one">
              <Select.ItemText>one</Select.ItemText>
            </Select.Item>
          </Select.Viewport>
        </Select.Content>
      </Select>
      <ToggleGroup type="single">
        <ToggleGroup.Item
          value="a"
          size={size}
          testID={id('toggle')}
          aria-label={`Toggle ${name}`}
        >
          <ChevronRight />
        </ToggleGroup.Item>
      </ToggleGroup>
      <Tabs size={size} defaultValue="a">
        <Tabs.List>
          <Tabs.Tab value="a" testID={id('tab')}>
            Tab
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Content value="a">
          <Paragraph>Tab panel</Paragraph>
        </Tabs.Content>
      </Tabs>
      <Checkbox size={size} testID={id('checkbox')} aria-label={`Checkbox ${name}`} />
      <RadioGroup value="a">
        <RadioGroup.Item
          size={size}
          value="a"
          testID={id('radio')}
          aria-label={`Radio ${name}`}
        />
      </RadioGroup>
      <Switch size={size} testID={id('switch')} aria-label={`Switch ${name}`}>
        <Switch.Thumb />
      </Switch>
      <Slider width={120} size={size} defaultValue={[50]}>
        <Slider.Track>
          <Slider.TrackActive />
        </Slider.Track>
        <Slider.Thumb testID={id('slider')} index={0} aria-label="Volume" />
      </Slider>
      <Label testID={id('label')} size={size === 'md' ? 'sm' : size}>
        Label
      </Label>
      <Avatar circular size="4" testID={id('avatar')}>
        <Avatar.Fallback bg="blue-500" />
      </Avatar>
      <YStack render="ul" margin={0} padding={0} passThrough={!isWeb}>
        <ListItem
          title="Item"
          subTitle="Sub"
          width={140}
          testID={id('listitem')}
          size={size}
        />
      </YStack>
    </XStack>
  )
}

// Use the bundled face for the line-height and padding measurements on each platform.
export function ControlSizesCase() {
  return (
    <FontLanguage body="en">
      <YStack p="4" gap="4">
        {[undefined, ...CONTROL_SIZES].map((size) => (
          <SizeSamples size={size} key={size ?? 'default'} />
        ))}
        <XStack gap="3" items="center">
          <Square size="5" bg="blue-500" testID="sizes-square-5" />
        </XStack>
      </YStack>
    </FontLanguage>
  )
}

export function NativeTouchTargetsCase() {
  const threshold = isAndroid ? 48 : 44
  return (
    <YStack p="4" gap="4">
      <SizeSamples />
      <XStack gap="3">
        {[threshold, threshold - 1].map((height) => (
          <Button
            key={height}
            testID={`sizes-seed-${height}`}
            width={threshold}
            minWidth={threshold}
            height={height}
            minHeight={height}
            maxHeight={height}
          >
            A
          </Button>
        ))}
      </XStack>
    </YStack>
  )
}
