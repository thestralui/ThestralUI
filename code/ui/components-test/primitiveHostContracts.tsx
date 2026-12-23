import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { getNativeCapabilities } from '@thestralui/constants'
import { ThestralUIProvider, View, Text, createThestralUI } from '@thestralui/core'
import { AlertDialog } from '@thestralui/alert-dialog'
import { Checkbox } from '@thestralui/checkbox'
import { Dialog } from '@thestralui/dialog'
import { Input, TextArea } from '@thestralui/input'
import { ListItem } from 'thestralui'
import { PortalProvider } from '@thestralui/portal'
import { Progress } from '@thestralui/progress'
import { RadioGroup } from '@thestralui/radio-group'
import { Select } from '@thestralui/select'
import { Slider } from '@thestralui/slider'
import { Spinner } from '@thestralui/spinner'
import { Switch } from '@thestralui/switch'
import { TooltipSimple } from '@thestralui/tooltip'
import { Alert } from 'react-native'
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
  const [box, small, large, accessory] = controls
  expect(box.props.configuration).toMatchObject({ kind: 'checkbox', value: 'mixed' })
  expect(small.props.configuration).toMatchObject({
    kind: android ? 'radio' : 'inline',
    value: 'true',
  })
  expect(large.props.configuration).toMatchObject({
    label: 'Large',
    value: android ? 'false' : '',
  })
  expect(accessory.props.configuration).toMatchObject(
    android
      ? { kind: 'checkbox', value: 'true' }
      : { kind: 'inline', inlineIndicator: 'checkmark', value: 'true' }
  )
  await act(async () =>
    box.props.onInputChange({ nativeEvent: { value: android ? 'true' : true } })
  )
  await act(async () => large.props.onInputChange({ nativeEvent: { value: 'true' } }))
  expect(check).toHaveBeenCalledExactlyOnceWith(true)
  expect(select).toHaveBeenCalledExactlyOnceWith('large')
  const progress = android ? root.findByType('GaugeTrackView' as never) : controls[4]
  expect(progress.props.configuration).toMatchObject({
    variant: 'linear',
    fraction: 0.375,
  })
  if (android)
    expect(controls[4].props.configuration).toMatchObject({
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
    animating: true,
    hidesWhenStopped: false,
  })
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
