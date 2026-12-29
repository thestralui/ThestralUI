import { Accordion } from '@thestralui/ui/components/data-display/accordion/index'
import { Checkbox } from '@thestralui/ui/components/forms/checkbox/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  isWeb,
  style,
  ThestralUIProvider,
  Text,
} from 'thestralui/styling'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { Tabs } from '@thestralui/ui/components/navigation/tabs/index'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import type { ReactElement } from 'react'

const config = createThestralUI(getDefaultThestralUIConfig())
const options = ['one', 'two']
const activeStyle = style({ opacity: 0.5 })
type State = string | boolean | number[]
export type Props = Record<string, unknown>
export interface Family {
  name: string
  prop: string
  defaultProp: string
  onChange: string
  initial: State
  next: State
  content(props: Props): ReactElement
  attribute: string
}

const selection = {
  prop: 'value',
  defaultProp: 'defaultValue',
  onChange: 'onValueChange',
  initial: 'one',
  next: 'two',
}
const checked = {
  prop: 'checked',
  defaultProp: 'defaultChecked',
  onChange: 'onCheckedChange',
  initial: true,
  next: false,
  attribute: 'aria-checked',
}
export const checkbox: Family = {
  ...checked,
  name: 'Checkbox',
  content: (props) => <Checkbox testID="two" {...props} />,
}

export const families: Family[] = [
  {
    ...selection,
    name: 'Tabs',
    content: (props) => (
      <Tabs {...props}>
        <Tabs.List>
          {options.map((id) => (
            <Tabs.Tab key={id} value={id} testID={id} />
          ))}
        </Tabs.List>
      </Tabs>
    ),
    attribute: 'aria-selected',
  },
  {
    ...selection,
    name: 'Accordion',
    content: (props) => (
      <Accordion type="single" {...props}>
        {options.map((id) => (
          <Accordion.Item key={id} value={id}>
            <Accordion.Header>
              <Accordion.Trigger testID={id} />
            </Accordion.Header>
          </Accordion.Item>
        ))}
      </Accordion>
    ),
    attribute: 'aria-expanded',
  },
  checkbox,
  { ...checked, name: 'Switch', content: (props) => <Switch testID="two" {...props} /> },
  {
    ...selection,
    name: 'Slider',
    initial: [19],
    next: [20],
    content: (props) => (
      <Slider testID="track" {...props}>
        <Slider.Thumb index={0} testID="two" />
      </Slider>
    ),
    attribute: 'aria-valuenow',
  },
  {
    ...selection,
    name: 'Select',
    content: (props) => (
      <Select native="web" open={!isWeb} {...props}>
        <Select.Group testID="select">
          {options.map((id) => (
            <Select.Item testID={id} value={id} key={id}>
              <Select.ItemText>{id}</Select.ItemText>
            </Select.Item>
          ))}
        </Select.Group>
      </Select>
    ),
    attribute: 'aria-selected',
  },
  {
    ...selection,
    name: 'ToggleGroup',
    content: (props) => (
      <ToggleGroup type="single" {...props}>
        {options.map((id) => (
          <ToggleGroup.Item key={id} value={id} testID={id} activeStyle={activeStyle} />
        ))}
      </ToggleGroup>
    ),
    attribute: 'data-state',
  },
  {
    ...selection,
    name: 'RadioGroup',
    content: (props) => (
      <RadioGroup {...props}>
        {options.map((id) => (
          <RadioGroup.Item key={id} value={id} testID={id} />
        ))}
      </RadioGroup>
    ),
    attribute: 'aria-checked',
  },
  {
    name: 'Popover',
    prop: 'open',
    defaultProp: 'defaultOpen',
    onChange: 'onOpenChange',
    initial: false,
    next: true,
    content: (props) => (
      <Popover {...props}>
        <Popover.Trigger testID="two">
          <Text>Details</Text>
        </Popover.Trigger>
      </Popover>
    ),
    attribute: 'aria-expanded',
  },
]

export function tree(family: Family, props: Props) {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      {family.content(props)}
    </ThestralUIProvider>
  )
}
