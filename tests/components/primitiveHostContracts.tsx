import { DirectionProvider } from 'thestralui/hooks'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { getNativeCapabilities } from 'thestralui/styling'
import { ThestralUIProvider, View, Text, createThestralUI } from 'thestralui/styling'
import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { Checkbox } from '@thestralui/ui/components/forms/checkbox/index'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Input, TextArea } from '@thestralui/ui/components/forms/input/index'
import { Group, ListItem } from 'thestralui'
import { Button } from 'thestralui/button'
import { Select as StyledSelect } from 'thestralui/select'
import { PortalProvider } from 'thestralui/unstyled'
import { Progress } from '@thestralui/ui/components/feedback/progress/index'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { Spinner } from '@thestralui/ui/components/feedback/spinner/index'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { TooltipSimple } from '@thestralui/ui/components/overlays/tooltip/index'
import { Alert } from 'react-native'
import { useState } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: {
    OS: process.env.TEST_NATIVE_PLATFORM || 'ios',
    Version: process.env.TEST_NATIVE_PLATFORM === 'android' ? 31 : 26,
  },
  Switch: 'Switch',
  ActivityIndicator: 'ActivityIndicator',
  Modal: 'Modal',
  Alert: { alert: vi.fn() },
  BackHandler: { addEventListener: () => ({ remove() {} }) },
  findNodeHandle: () => 1,
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = getNativeCapabilities().platform === 'android'
const input = android ? 'MaterialInputView' : 'SystemInputView'
let tree: ReactTestRenderer | undefined

async function mount(node: React.ReactNode) {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <PortalProvider shouldAddRootHost>{node}</PortalProvider>
      </ThestralUIProvider>
    )
  })
  return tree!.root
}

afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  vi.clearAllMocks()
})

test('Button routes only requested platforms to one system action and keeps its native width inside the card', async () => {
  const activate = vi.fn()
  const root = await mount(
    <View width={160} testID="actions">
      <Button testID="drawn-action">Custom</Button>
      <Button native={android ? 'ios' : 'android'} testID="other-action">
        Other
      </Button>
      <Button
        native={['mobile']}
        icon="check"
        variant="bordered"
        size="sm"
        onPress={activate}
        testID="save"
      >
        Save <Button.Text>{3}</Button.Text>
      </Button>
      <Button native disabled variant="destructive" iconAfter="minus" onPress={activate}>
        Delete
      </Button>
    </View>
  )
  const card = root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'actions'
  )
  const hosts = card.findAllByType(
    (android ? 'MaterialActionView' : 'GlassButtonView') as never
  )
  expect(hosts).toHaveLength(2)
  const [button, disabled] = hosts
  const config = (node: typeof root) => (android ? node.props.configuration : node.props)
  expect(config(button)).toMatchObject({
    title: 'Save 3',
    buttonVariant: 'bordered',
    controlSize: 'sm',
    systemImage: 'checkmark',
  })
  expect(config(disabled)).toMatchObject({
    title: 'Delete',
    buttonVariant: 'destructive',
    imagePlacement: 'trailing',
    ...(android ? { disabled: true } : { controlDisabled: true }),
  })
  expect(disabled.props.onActivate).toBeUndefined()
  expect(button.children).toHaveLength(0)
  await act(async () => button.props.onActivate())
  expect(activate).toHaveBeenCalledOnce()
  for (const testID of ['drawn-action', 'other-action']) {
    expect(
      card.findAll(
        (node) => typeof node.type === 'string' && node.props.testID === testID
      )
    ).toHaveLength(1)
  }
  const style = (node: typeof root) =>
    Object.assign({}, ...[node.props.style].flat(Infinity))
  expect(style(card).width).toBe(160)
  await act(async () =>
    button.props.onIntrinsicSize({ nativeEvent: { width: 320, height: 55 } })
  )
  expect(style(button)).toMatchObject({ width: 320, height: 55, maxWidth: '100%' })
})

test('Group spaces native Material buttons and preserves custom and drawn layouts', async () => {
  const actions = (native: boolean) =>
    ['Day', 'Week'].map((label) => (
      <Group.Item key={label}>
        <Button native={native}>{label}</Button>
      </Group.Item>
    ))
  const root = await mount(
    <View>
      <Group testID="platform" orientation="horizontal">
        {actions(true)}
      </Group>
      <Group testID="custom" orientation="horizontal" gap={8}>
        {actions(true)}
      </Group>
      <Group testID="drawn" orientation="horizontal">
        {actions(false)}
      </Group>
    </View>
  )
  const gap = (id: string) => {
    const frame = root.find(
      (node) => typeof node.type === 'string' && node.props.testID === id
    )
    return Object.assign({}, ...[frame.props.style].flat(Infinity)).gap
  }
  expect(gap('platform')).toBe(android ? 12 : undefined)
  expect(gap('custom')).toBe(8)
  expect(gap('drawn')).toBeUndefined()
})

test('native Button maps every named variant to a platform configuration', async () => {
  const variants = [
    'filled',
    'tinted',
    'soft',
    'bordered',
    'outlined',
    'plain',
    'text',
    'quiet',
    'destructive',
    'glass',
  ] as const
  const root = await mount(
    <View>
      {variants.map((variant) => (
        <Button key={variant} native variant={variant}>
          Save
        </Button>
      ))}
    </View>
  )
  const hosts = root.findAllByType(
    (android ? 'MaterialActionView' : 'GlassButtonView') as never
  )
  expect(
    hosts.map(({ props }) => (android ? props.configuration : props).buttonVariant)
  ).toEqual([
    'filled',
    'tinted',
    'tinted',
    'bordered',
    'bordered',
    'plain',
    'plain',
    'plain',
    'destructive',
    'glass',
  ])
})

test('native Button keeps its label for custom icons and accepts an explicit symbol override', async () => {
  const warning = vi.spyOn(console, 'warn')
  try {
    const root = await mount(
      <View>
        <Button native icon={<View />} aria-label="Saved" />
        <Button native iconAfter={<View />} systemImage="star" iconSize={20} size="lg">
          Save
        </Button>
      </View>
    )
    const hosts = root.findAllByType(
      (android ? 'MaterialActionView' : 'GlassButtonView') as never
    )
    const [label, mapped] = hosts.map(({ props }) =>
      android ? props.configuration : props
    )
    expect(label.title).toBe('Saved')
    expect(label.systemImage).toBeUndefined()
    expect(warning).toHaveBeenCalledWith(expect.stringContaining('Use systemImage'))
    expect(mapped).toMatchObject({
      title: 'Save',
      controlSize: 'lg',
      systemImage: 'star',
      imagePlacement: 'trailing',
      systemImageSize: 20,
    })
  } finally {
    warning.mockRestore()
  }
})

if (!android) {
  test('a single unlabelled Select.Group keeps both options in the UIKit pop-up', async () => {
    const root = await mount(
      <StyledSelect native defaultValue="a">
        <StyledSelect.Content>
          <StyledSelect.Viewport>
            <StyledSelect.Group>
              <StyledSelect.Item value="a" textValue="Home" />
              <StyledSelect.Item value="b" textValue="Work" disabled />
            </StyledSelect.Group>
          </StyledSelect.Viewport>
        </StyledSelect.Content>
      </StyledSelect>
    )
    const picker = root.findByType(input as never)
    expect(picker.props.configuration).toMatchObject({ kind: 'menu', value: 'a' })
    expect(picker.props.configuration.options).toEqual([
      { value: 'a', label: 'Home', disabled: undefined },
      { value: 'b', label: 'Work', disabled: true },
    ])
  })
}

test('styled Select reads nested groups and disabled items, accepts native edits and constrains the picker to 160', async () => {
  const choose = vi.fn()
  const root = await mount(
    <View width={160} testID="choices">
      <StyledSelect>
        <StyledSelect.Trigger testID="drawn-trigger">
          <StyledSelect.Value placeholder="Drawn" />
        </StyledSelect.Trigger>
      </StyledSelect>
      <StyledSelect native={android ? 'ios' : 'android'}>
        <StyledSelect.Trigger testID="other-trigger">
          <StyledSelect.Value placeholder="Other" />
        </StyledSelect.Trigger>
      </StyledSelect>
      <StyledSelect native="mobile" defaultValue="a" onValueChange={choose}>
        <StyledSelect.Trigger testID="choice" aria-label="Destination">
          <StyledSelect.Value placeholder="Choose" />
        </StyledSelect.Trigger>
        <StyledSelect.Content>
          <StyledSelect.Viewport>
            <StyledSelect.Group>
              <StyledSelect.Label>Recent</StyledSelect.Label>
              <>
                <StyledSelect.Item value="a">
                  <StyledSelect.ItemText>Home {1}</StyledSelect.ItemText>
                  <StyledSelect.ItemIndicator>✓</StyledSelect.ItemIndicator>
                </StyledSelect.Item>
                <StyledSelect.Item value="b" disabled textValue="Work" />
              </>
            </StyledSelect.Group>
            <StyledSelect.Group aria-label="All">
              <StyledSelect.Item value="c" testID="other">
                <StyledSelect.ItemText>Other</StyledSelect.ItemText>
              </StyledSelect.Item>
            </StyledSelect.Group>
          </StyledSelect.Viewport>
        </StyledSelect.Content>
      </StyledSelect>
    </View>
  )
  const card = root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'choices'
  )
  for (const testID of ['drawn-trigger', 'other-trigger']) {
    expect(
      card.findAll(
        (node) => typeof node.type === 'string' && node.props.testID === testID
      )
    ).toHaveLength(1)
  }
  const picker = card.findByType(input as never)
  expect(picker.props.configuration).toMatchObject({
    label: 'Destination',
    placeholder: 'Choose',
    value: 'a',
    presentation: android ? 'dropdown' : 'menu',
    options: [
      { value: 'a', label: 'Home 1', group: 1, groupLabel: 'Recent' },
      { value: 'b', label: 'Work', group: 1, disabled: true },
      { value: 'c', label: 'Other', group: 2, groupLabel: 'All', testID: 'other' },
    ],
  })
  const style = (node: typeof root) =>
    Object.assign({}, ...[node.props.style].flat(Infinity))
  expect(style(card).width).toBe(160)
  expect(style(picker)).toMatchObject({ width: 160, maxWidth: '100%' })
  await act(async () =>
    picker.props.onInputSize({ nativeEvent: { width: 92, height: 34 } })
  )
  expect(style(picker).height).toBe(android ? 48 : 44)
  await act(async () =>
    picker.props.onInputSize({ nativeEvent: { width: 275, height: 50 } })
  )
  expect(style(picker).height).toBe(50)
  expect(style(picker)).toMatchObject({ width: 275, maxWidth: '100%' })
  await act(async () => picker.props.onInputChange({ nativeEvent: { value: 'b' } }))
  expect(choose).not.toHaveBeenCalled()
  await act(async () => picker.props.onInputChange({ nativeEvent: { value: 'c' } }))
  expect(choose).toHaveBeenCalledExactlyOnceWith(
    'c',
    expect.objectContaining({ reason: 'native-change' })
  )
  expect(picker.props.configuration.value).toBe('c')
})

test('native Select passes all choices and the selection to a platform picker and rejects disabled and stale edits', async () => {
  const change = vi.fn()
  const root = await mount(
    <Select native value="a" onValueChange={change}>
      <Select.Trigger testID="picker" aria-label="Destination">
        <Select.Value placeholder="Choose" />
      </Select.Trigger>
      <Select.Content>
        <Select.Viewport>
          <Select.Item value="a">
            <Select.ItemText>Home</Select.ItemText>
          </Select.Item>
          <Select.Item value="b">
            <Select.ItemText>Work</Select.ItemText>
          </Select.Item>
          <Select.Item value="c" disabled>
            <Select.ItemText>Other</Select.ItemText>
          </Select.Item>
        </Select.Viewport>
      </Select.Content>
    </Select>
  )
  const picker = root.findByType(input as never)
  expect(picker.props.configuration).toMatchObject({
    kind: android ? 'picker' : 'menu',
    value: 'a',
    label: 'Destination',
    options: [
      { value: 'a', label: 'Home' },
      { value: 'b', label: 'Work' },
      { value: 'c', label: 'Other', disabled: true },
    ],
  })
  const stale = picker.props.onInputChange
  await act(async () => stale({ nativeEvent: { value: 'c' } }))
  expect(change).not.toHaveBeenCalled()
  await act(async () => picker.props.onInputChange({ nativeEvent: { value: 'b' } }))
  expect(change.mock.calls[0]?.[0]).toBe('b')
  await act(async () => stale({ nativeEvent: { value: 'b' } }))
  expect(change).toHaveBeenCalledOnce()
  expect(picker.props.configuration.value).toBe('a')
})

test('a queued choice delivered to the latest callback cannot edit a replacement Select', async () => {
  const original = vi.fn()
  const replacement = vi.fn()
  function Owner() {
    const [second, setSecond] = useState(false)
    return (
      <>
        <View testID="rebind" onPress={() => setSecond(true)} />
        <Select native defaultValue="a" onValueChange={second ? replacement : original}>
          <Select.Trigger testID={second ? 'next' : 'first'} />
          <Select.Item value="a">Home</Select.Item>
          <Select.Item value="b">Work</Select.Item>
        </Select>
      </>
    )
  }
  const root = await mount(<Owner />)
  const field = () => root.findByType(input as never)
  const queued = { value: 'b', stepContext: field().props.configuration.stepContext }
  await act(async () => root.findByProps({ testID: 'rebind' }).props.onPress())
  const next = field().props.configuration.stepContext
  expect(next).not.toBe(queued.stepContext)
  await act(async () => field().props.onInputChange({ nativeEvent: queued }))
  expect(original).not.toHaveBeenCalled()
  expect(replacement).not.toHaveBeenCalled()
  expect(field().props.configuration.value).toBe('a')
  await act(async () =>
    field().props.onInputChange({ nativeEvent: { value: 'b', stepContext: next } })
  )
  expect(replacement).toHaveBeenCalledExactlyOnceWith(
    'b',
    expect.objectContaining({ reason: 'native-change' })
  )
})

test('multiple Select shows labels with one accessible checkbox and one toggle per tap', async () => {
  const change = vi.fn()
  const root = await mount(
    <View width={160}>
      <Select native multiple defaultValue={[]} onValueChange={change}>
        <Select.Item value="a" testID="home">
          Home
        </Select.Item>
        <Select.Item value="b" testID="work" disabled>
          Work
        </Select.Item>
      </Select>
    </View>
  )
  const labels = root.findAll(
    (node) => node.props['aria-hidden'] === true && node.props.tabIndex === -1,
    { deep: false }
  )
  const boxes = root.findAllByType(input as never)
  expect(boxes).toHaveLength(2)
  expect(labels.map((node) => node.findByType('Text' as never).props.children)).toEqual([
    'Home',
    'Work',
  ])
  for (const [index, field] of boxes.entries()) {
    expect(field.props.configuration).toMatchObject({
      kind: 'checkbox',
      label: index ? 'Work' : 'Home',
      value: 'false',
    })
    expect(field.props.style[0].maxWidth).toBe('100%')
    expect(labels[index].props).toMatchObject({
      accessible: false,
      minWidth: 0,
      flexShrink: 1,
    })
    expect(labels[index].parent?.props.onPress).toBeUndefined()
  }
  expect(labels[1].props.onPress).toBeUndefined()
  expect(boxes[1].props.configuration.disabled).toBe(true)
  await act(async () => boxes[1].props.onInputChange({ nativeEvent: { value: 'true' } }))
  expect(change).not.toHaveBeenCalled()
  await act(async () => labels[0].props.onPress())
  expect(change).toHaveBeenCalledExactlyOnceWith(
    ['a'],
    expect.objectContaining({ reason: 'native-change' })
  )
  expect(boxes[0].props.configuration.value).toBe('true')
  await act(async () => boxes[0].props.onInputChange({ nativeEvent: { value: 'false' } }))
  expect(change).toHaveBeenCalledTimes(2)
  expect(change.mock.calls[1][0]).toEqual([])
  expect(boxes[0].props.configuration.value).toBe('false')
})

test('native Select rejects edits when the only group or the trigger is disabled', async () => {
  const choose = vi.fn()
  const root = await mount(
    <View>
      {[false, true].map((disabled) => (
        <Select native key={String(disabled)} onValueChange={choose}>
          <Select.Trigger disabled={disabled}>
            <Select.Value placeholder="Choose" />
          </Select.Trigger>
          <Select.Group aria-disabled={!disabled}>
            <Select.Item value="a">
              <Select.ItemText>Item</Select.ItemText>
            </Select.Item>
          </Select.Group>
        </Select>
      ))}
    </View>
  )
  const pickers = root.findAllByType(input as never)
  expect(pickers).toHaveLength(2)
  expect(pickers[0].props.configuration.options[0].disabled).toBe(true)
  for (const picker of pickers) {
    expect(picker.props.configuration).toMatchObject({
      placeholder: 'Choose',
      disabled: true,
    })
    await act(async () => picker.props.onInputChange({ nativeEvent: { value: 'a' } }))
  }
  expect(choose).not.toHaveBeenCalled()
})

test('native Slider binds the numeric range and receives native gestures without rendering a responder thumb', async () => {
  const change = vi.fn()
  const root = await mount(
    <Slider native min={1} max={5} step={0.5} value={[2]} onValueChange={change}>
      <Slider.Thumb testID="same-style-thumb" />
    </Slider>
  )
  const host = root.findByType(input as never)
  expect(host.props.configuration).toMatchObject({
    kind: 'slider',
    min: 1,
    max: 5,
    step: 0.5,
    value: android ? '2' : 2,
  })
  expect(root.findAllByProps({ testID: 'same-style-thumb' })).toHaveLength(0)
  await act(async () =>
    host.props.onInputChange({ nativeEvent: { value: android ? '3.5' : 3.5 } })
  )
  expect(change).toHaveBeenCalledExactlyOnceWith([3.5])
})

test('native controls preserve mixed, selected, disabled and fractional state', async () => {
  const check = vi.fn(),
    select = vi.fn()
  const root = await mount(
    <>
      <Checkbox native checked="indeterminate" onCheckedChange={check} />
      <RadioGroup native value="small" onValueChange={select}>
        <RadioGroup.Item value="small" aria-label="Small" />
        <RadioGroup.Item value="large" aria-label="Large" />
      </RadioGroup>
      <ListItem native title="Favorite" checked />
      <Progress native max={8} value={3} />
      <Switch native checked disabled />
      <Spinner />
    </>
  )
  const controls = root.findAllByType(input as never)
  const [box, radios] = controls
  expect(box.props.configuration).toMatchObject({ kind: 'checkbox', value: 'mixed' })
  if (android) {
    expect(radios.props.configuration).toMatchObject({
      kind: 'radio',
      accessibilityLabel: 'Small',
      value: 'true',
    })
    expect(controls[2].props.configuration).toMatchObject({
      kind: 'radio',
      accessibilityLabel: 'Large',
      value: 'false',
    })
  } else {
    expect(controls).toHaveLength(2)
    expect(radios.props.configuration).toMatchObject({
      kind: 'inline',
      inlineIndicator: 'checkmark',
      value: 'small',
      options: [
        { label: 'Small', value: 'small' },
        { label: 'Large', value: 'large' },
      ],
    })
  }
  const row = root.findByType(
    (android ? 'MaterialListItemView' : 'SystemListItemView') as never
  )
  expect(row.props.configuration).toMatchObject({
    title: 'Favorite',
    accessory: 'checkmark',
    checked: true,
  })
  await act(async () =>
    box.props.onInputChange({ nativeEvent: { value: android ? 'true' : true } })
  )
  const large = android ? controls[2] : radios
  await act(async () =>
    large.props.onInputChange({ nativeEvent: { value: android ? 'true' : 'large' } })
  )
  expect(check).toHaveBeenCalledExactlyOnceWith(true)
  expect(select).toHaveBeenCalledExactlyOnceWith('large')
  expect(radios.props.configuration.value).toBe(android ? 'true' : 'small')
  const progress = root.findByType(
    (android ? 'MaterialProgressView' : 'SystemProgressView') as never
  )
  expect(progress.props.configuration).toMatchObject({
    indeterminate: false,
    value: 0.375,
  })
  if (android)
    expect(controls[3].props.configuration).toMatchObject({
      kind: 'toggle',
      value: 'true',
      disabled: true,
    })
  else
    expect(root.findByType('Switch' as never).props).toMatchObject({
      value: true,
      disabled: true,
    })
  expect(root.findByType('ActivityIndicator' as never).props).toMatchObject({
    color: null,
    animating: true,
    hidesWhenStopped: false,
  })
})

test('a 160 point card uses the native switch only on the requested platform and keeps the OS spinner', async () => {
  const change = vi.fn()
  const root = await mount(
    <View width={160} testID="card">
      <Switch testID="drawn" />
      <Switch testID="other" native={android ? 'ios' : 'android'} />
      <Switch
        testID="alerts"
        native={['mobile']}
        aria-label="Alerts"
        onCheckedChange={change}
      />
      <Spinner size="large" />
    </View>
  )
  const toggle = root.findByType((android ? input : 'Switch') as never)
  const style = (node: typeof root) =>
    Object.assign({}, ...[node.props.style].flat(Infinity))
  const card = root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'card'
  )
  expect(style(card).width).toBe(160)
  expect(toggle.props.testID).toBe('alerts')
  for (const testID of ['drawn', 'other']) {
    const frame = root.find(
      (node) => typeof node.type === 'string' && node.props.testID === testID
    )
    expect(frame.type).not.toBe(toggle.type)
    expect(frame.props.configuration).toBeUndefined()
  }
  if (android) {
    expect(toggle.props.configuration).toMatchObject({
      kind: 'toggle',
      label: 'Alerts',
      value: 'false',
    })
    expect(style(toggle).width).toBeLessThanOrEqual(style(card).width)
    expect(style(toggle).maxWidth).toBe('100%')
    await act(async () => toggle.props.onInputChange({ nativeEvent: { value: 'true' } }))
    expect(toggle.props.configuration.value).toBe('true')
  } else {
    expect(toggle.props.accessibilityLabel).toBe('Alerts')
    await act(async () => toggle.props.onValueChange(true))
    expect(toggle.props.value).toBe(true)
  }
  expect(change).toHaveBeenCalledExactlyOnceWith(true)
  expect(card.findByType('ActivityIndicator' as never).props.size).toBe('large')
})

test('Switch keeps intrinsic bounds and respects parent alignment and authored frames', async () => {
  const root = await mount(
    <View width={160} alignItems="center">
      <Switch native />
      <Switch native nativeProps={{ style: { alignSelf: 'flex-end', width: 90 } }} />
    </View>
  )
  const [toggle, custom] = root.findAllByType((android ? input : 'Switch') as never)
  const size = android ? { width: 52, height: 48 } : { width: 63, height: 28 }
  await act(async () => {
    for (const host of [toggle, custom]) {
      if (android) host.props.onInputSize({ nativeEvent: size })
      else host.props.onLayout({ nativeEvent: { layout: { ...size, x: 0, y: 0 } } })
    }
  })
  const style = (node: typeof root) =>
    Object.assign({}, ...[node.props.style].flat(Infinity))
  expect(style(toggle)).toMatchObject({ ...size, alignSelf: 'auto' })
  expect(style(custom)).toMatchObject({ alignSelf: 'flex-end', width: 90 })
})

test.runIf(android)(
  'a linked Material spinner uses the circular progress host at both sizes',
  async () => {
    const host = getNativeCapabilities().modules.ThestralComponents
    const previous = host.circularProgress
    host.circularProgress = true
    try {
      const root = await mount(
        <>
          <Spinner />
          <Spinner size="large" color="#ff0000" />
        </>
      )
      const rings = root.findAllByType('MaterialProgressView' as never)
      expect(rings).toHaveLength(2)
      for (const [index, circular] of ['small', 'large'].entries()) {
        const { configuration, style } = rings[index].props
        expect(configuration).toMatchObject({ circular, indeterminate: true })
        const side = index ? 48 : 24
        expect(Object.assign({}, ...style)).toMatchObject({ width: side, height: side })
      }
      expect(rings[0].props.tint).toBeUndefined()
      expect(rings[1].props.tint).toBeDefined()
    } finally {
      host.circularProgress = previous
    }
  }
)

test('native switches keep their external label and extended touch area', async () => {
  const change = vi.fn()
  const root = await mount(
    <View width={160}>
      <Text id="notify">Notify me</Text>
      <Switch native aria-labelledby="notify" hitSlop={8} onCheckedChange={change} />
    </View>
  )
  const toggle = root.findByType((android ? input : 'Switch') as never)
  expect(
    android ? toggle.props.configuration.labelledBy : toggle.props.accessibilityLabelledBy
  ).toBe('notify')
  await act(async () =>
    toggle.props.onLayout({
      nativeEvent: { layout: { x: 4, y: 12, width: 56, height: 48 } },
    })
  )
  const extension = root.find(
    (node) =>
      typeof node.type === 'string' &&
      node.props.hitSlop === 8 &&
      node.props.accessible === false
  )
  // The styled View translates onPress into responder props on its host.
  expect(extension.props.importantForAccessibility).toBe('no')
  const hitArea = root.find(
    (node) =>
      node.props.hitSlop === 8 &&
      node.props.accessible === false &&
      typeof node.props.onPress === 'function'
  )
  await act(async () => hitArea.props.onPress({}))
  expect(change).toHaveBeenCalledExactlyOnceWith(true)
})

test('native text fields retain decimal input, password semantics and selectable read-only text', async () => {
  const root = await mount(
    <>
      <Input native type="number" readOnly value="4.5" />
      <Input native type="number" step={1} />
      <Input native type="password" />
    </>
  )
  const fields = root.findAllByType((android ? 'MaterialTextFieldView' : input) as never)
  expect(fields.map((field) => field.props.configuration)).toMatchObject([
    { kind: 'text', keyboardType: 'decimal-pad', readOnly: true, value: '4.5' },
    { kind: 'text', keyboardType: 'number-pad' },
    {
      kind: 'text',
      secureTextEntry: true,
      textContentType: 'password',
      autoComplete: 'current-password',
    },
  ])
})

test('native multiline input renders the platform editor with the authored text', async () => {
  const root = await mount(
    <TextArea native testID="memo" rows={4} value={'First\nSecond'} />
  )
  const editor = root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'memo'
  )
  expect(editor.type).toBe('TextInput')
  expect(editor.props).toMatchObject({ multiline: true, value: 'First\nSecond' })
})

test('a tooltip uses the platform interaction and exposes a spoken hint', async () => {
  const root = await mount(
    <TooltipSimple label="Add to list">
      <View testID="target" />
    </TooltipSimple>
  )
  const host = root.findByType((android ? 'MaterialTooltipView' : 'TooltipView') as never)
  expect(host.props.text).toBe('Add to list')
  expect(host.findByProps({ testID: 'target' }).props.accessibilityHint).toBe(
    'Add to list'
  )
})

test('native Dialog presents one platform window and passes its dismissal policy to the host', async () => {
  const root = await mount(
    <Dialog native defaultOpen cancelable={false}>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content>
          <Text>Body</Text>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
  const host = root.findByType(
    (android ? 'MaterialDialogView' : 'PresentationContentView') as never
  )
  expect(host.props.open).toBe(true)
  expect(host.props).toMatchObject(
    android
      ? { cancelable: false, dismissOnTouchOutside: false }
      : { kind: 'sheet', dismissible: false, dismissOnOverlayPress: false }
  )
  expect(
    host.findAll(
      (node) => typeof node.type === 'string' && node.children.includes('Body')
    )
  ).toHaveLength(1)
})

test('native AlertDialog flattens nested text, preserves cancel order and completes only once', async () => {
  const change = vi.fn()
  await mount(
    <AlertDialog native defaultOpen onOpenChange={change}>
      <AlertDialog.Content>
        <AlertDialog.Title>
          Remove <Text>{3}</Text> items
        </AlertDialog.Title>
        <AlertDialog.Description>
          From <Text>Archive</Text>
        </AlertDialog.Description>
        <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
        <AlertDialog.Action>Later</AlertDialog.Action>
        <AlertDialog.Destructive>Remove</AlertDialog.Destructive>
      </AlertDialog.Content>
    </AlertDialog>
  )
  const [title, description, actions, options] = vi.mocked(Alert.alert).mock.calls[0]
  expect([title, description]).toEqual(['Remove 3 items', 'From Archive'])
  expect(actions?.map((button) => button.text)).toEqual(
    android ? ['Later', 'Cancel', 'Remove'] : ['Cancel', 'Later', 'Remove']
  )
  expect(options?.cancelable).toBe(true)
  await act(async () => {
    actions?.[2].onPress?.()
    options?.onDismiss?.()
  })
  expect(change).toHaveBeenCalledExactlyOnceWith(false)
})

test('system choices inherit the subtree direction and honor group overrides', async () => {
  const root = await mount(
    <DirectionProvider dir="rtl">
      <Checkbox native />
      <RadioGroup native>
        <RadioGroup.Item value="a" />
        <RadioGroup.Item value="b" />
      </RadioGroup>
      <Switch native />
      <RadioGroup native dir="ltr">
        <RadioGroup.Item value="override" />
      </RadioGroup>
    </DirectionProvider>
  )
  expect(
    root.findAllByType(input as never).map((host) => host.props.configuration.direction)
  ).toEqual(android ? ['rtl', 'rtl', 'rtl', 'rtl', 'ltr'] : ['rtl', 'rtl', 'ltr'])
})

if (!android) {
  test('iOS editing preferences reach the active text editor', async () => {
    const root = await mount(
      <>
        <Input native smartInsertDelete={false} />
        <Input native disableKeyboardShortcuts />
        <Input native />
      </>
    )
    const editors = root.findAllByType('TextInput' as never)
    expect(editors).toHaveLength(2)
    expect(editors[0].props.smartInsertDelete).toBe(false)
    expect(editors[1].props.disableKeyboardShortcuts).toBe(true)
    expect(
      root.findAllByType((android ? 'MaterialTextFieldView' : input) as never)
    ).toHaveLength(1)
  })
}

if (android) {
  test('Android inline artwork and spacing reach the text editor', async () => {
    const root = await mount(
      <>
        <Input native inlineImageLeft="search_icon" inlineImagePadding={13} />
        <Input native />
      </>
    )
    const editors = root.findAllByType('TextInput' as never)
    expect(editors).toHaveLength(1)
    expect(editors[0].props.inlineImageLeft).toBe('search_icon')
    expect(editors[0].props.inlineImagePadding).toBe(13)
    expect(
      root.findAllByType((android ? 'MaterialTextFieldView' : input) as never)
    ).toHaveLength(1)
  })
}

if (!android) {
  test('hiding the iOS caret uses the editor with independent selection tint', async () => {
    const root = await mount(
      <>
        <Input native caretHidden />
        <Input native />
      </>
    )
    const editors = root.findAllByType('TextInput' as never)
    expect(editors).toHaveLength(1)
    expect(editors[0].props.caretHidden).toBe(true)
    expect(
      root.findAllByType((android ? 'MaterialTextFieldView' : input) as never)
    ).toHaveLength(1)
  })
}

if (!android) {
  test('the iOS editor applies the requested truncation mode', async () => {
    const root = await mount(
      <>
        <Input native lineBreakModeIOS="middle" />
        <Input native />
      </>
    )
    const editors = root.findAllByType('TextInput' as never)
    expect(editors).toHaveLength(1)
    expect(editors[0].props.lineBreakModeIOS).toBe('middle')
    expect(
      root.findAllByType((android ? 'MaterialTextFieldView' : input) as never)
    ).toHaveLength(1)
  })
}
