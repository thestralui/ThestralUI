import {
  Button,
  Dialog,
  Popover,
  Select,
  Slider,
  Spinner,
  Switch,
  ToggleGroup,
  YStack,
} from 'thestralui'

export function NativeControlCardCase() {
  return (
    <YStack width={160} testID="control-card" gap="3">
      <Button native testID="action">
        Save
      </Button>
      <Select native defaultValue="home">
        <Select.Group testID="picker" aria-label="Destination">
          <Select.Item value="home">
            <Select.ItemText>Home</Select.ItemText>
          </Select.Item>
          <Select.Item value="work">
            <Select.ItemText>Work</Select.ItemText>
          </Select.Item>
        </Select.Group>
      </Select>
      {[[40], [20, 80]].map((values) => (
        <Slider
          key={values.length}
          height={36}
          native
          testID={values.length === 1 ? 'slider' : 'range'}
          defaultValue={values}
        >
          <Slider.Track>
            <Slider.TrackActive />
          </Slider.Track>
          {values.map((value, index) => (
            <Slider.Thumb key={value} index={index} aria-label={'Value ' + (index + 1)} />
          ))}
        </Slider>
      ))}
      {(['single', 'multiple'] as const).map((type) => (
        <ToggleGroup
          key={type}
          type={type}
          native
          testID={type}
          aria-label={type + ' selection'}
          flexDirection="row"
          defaultValue={type === 'single' ? 'a' : ['a', 'b']}
        >
          <ToggleGroup.Item value="a">A</ToggleGroup.Item>
          <ToggleGroup.Item value="b">B</ToggleGroup.Item>
        </ToggleGroup>
      ))}
      <Switch native testID="switch" aria-label="Enabled">
        <Switch.Thumb />
      </Switch>
      <Spinner testID="spinner" aria-label="Loading" />
      <Dialog native>
        <Dialog.Trigger asChild>
          <Button testID="dialog-trigger">Open dialog</Button>
        </Dialog.Trigger>
      </Dialog>
      <Popover native>
        <Popover.Trigger asChild>
          <Button testID="popover-trigger">Open menu</Button>
        </Popover.Trigger>
      </Popover>
    </YStack>
  )
}
