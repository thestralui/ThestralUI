import {
  Button,
  Checkbox,
  Input,
  Label,
  RadioGroup,
  Select,
  Slider,
  Spinner,
  Switch,
  Tabs,
  ThestralUIProvider,
  type ThestralUIProviderProps,
} from 'thestralui'

export function Controls({ config }: Pick<ThestralUIProviderProps, 'config'>) {
  return (
    <ThestralUIProvider
      config={config}
      defaultTheme={matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'}
    >
      <main>
        <Button id="Button" className="my-btn">
          Publish
        </Button>
        <Button id="disabled" disabled>
          Disabled
        </Button>
        <Button id="busy" aria-busy={true} aria-label="Saving">
          <Spinner data-testid="indicator" />
        </Button>
        <Input id="Input" defaultValue="Preference" aria-label="Preference" />
        <Label htmlFor="Checkbox">Checkbox</Label>
        <Checkbox id="Checkbox" defaultChecked>
          <Checkbox.Indicator>✓</Checkbox.Indicator>
        </Checkbox>
        <Label htmlFor="Switch">Switch</Label>
        <Switch id="Switch">
          <Switch.Thumb />
        </Switch>
        <RadioGroup defaultValue="radio">
          <Label htmlFor="RadioGroup">Radio</Label>
          <RadioGroup.Item id="RadioGroup" value="radio">
            <RadioGroup.Indicator />
          </RadioGroup.Item>
        </RadioGroup>
        <Select>
          <Select.Trigger id="Select">
            <Select.Value placeholder="Selection" />
          </Select.Trigger>
        </Select>
        <Tabs defaultValue="tab">
          <Tabs.List>
            <Tabs.Tab id="Tabs" value="tab">
              Account
            </Tabs.Tab>
          </Tabs.List>
        </Tabs>
        <Label htmlFor="Slider">Volume</Label>
        <Slider style={{ width: 160 }} defaultValue={[50]}>
          <Slider.Track>
            <Slider.TrackActive />
          </Slider.Track>
          <Slider.Thumb id="Slider" aria-label="Volume" />
        </Slider>
      </main>
    </ThestralUIProvider>
  )
}
