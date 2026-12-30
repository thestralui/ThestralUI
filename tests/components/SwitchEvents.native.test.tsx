import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { pressEvent } from '@thestralui/test-native/pressEvent'
import { focusFocusable } from 'thestralui/unstyled'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { useSwitch } from '@thestralui/ui/components/forms/switch/switch.headless'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

const android = process.env.TEST_NATIVE_PLATFORM === 'android'
vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Switch: 'Switch',
  findNodeHandle: () => 42,
}))
const config = createThestralUI(defaultConfig)
let tree: ReactTestRenderer
const mount = async (child: React.ReactNode) => {
  await act(async () => {
    tree = create(<ThestralUIProvider config={config}>{child}</ThestralUIProvider>, {
      createNodeMock: () => ({}),
    })
  })
  return tree.root
}
afterEach(async () => {
  await act(async () => tree?.unmount())
})
const layout = { nativeEvent: { layout: { x: 5, y: 1, width: 52, height: 32 } } }
const platformHost = () =>
  tree.root.find(
    (node) =>
      typeof node.type === 'string' &&
      (android
        ? Object.is(node.type, 'MaterialInputView')
        : Object.is(node.type, 'Switch'))
  )

test('a drawn switch calls the press handler before committing and honors cancellation', async () => {
  const change = vi.fn()
  const event = {
    ...pressEvent(),
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true
    },
  }
  const press = vi.fn((event: { preventDefault(): void }) => event.preventDefault())
  function Headless() {
    const { switchProps } = useSwitch({ onPress: press }, [false, change], null)
    return <button type="button" onClick={() => switchProps.onPress?.(event as never)} />
  }
  const root = await mount(<Headless />)
  await act(async () => root.findByType('button').props.onClick())
  expect(press).toHaveBeenCalledOnce()
  expect(change).not.toHaveBeenCalled()
})

test('a label edit notifies both native listeners and the owner once', async () => {
  const onChange = vi.fn()
  const onValueChange = vi.fn()
  const checked = vi.fn()
  await mount(
    <Switch
      id="labelled"
      native
      nativeProps={{ onChange, onValueChange }}
      onCheckedChange={checked}
    />
  )
  await act(async () => focusFocusable('labelled'))
  expect(checked).toHaveBeenCalledExactlyOnceWith(true)
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith(true)
  expect(onChange).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ nativeEvent: { target: 42, value: true } })
  )
})

test('the OS switch sends layout to both public and nested listeners', async () => {
  const top = vi.fn()
  const nested = vi.fn()
  await mount(<Switch native onLayout={top} nativeProps={{ onLayout: nested }} />)
  await act(async () => platformHost().props.onLayout(layout))
  expect(top).toHaveBeenCalledExactlyOnceWith(layout)
  expect(nested).toHaveBeenCalledExactlyOnceWith(layout)
})

test('a supplemental switch activation dispatches a complete native change event', async () => {
  const onChange = vi.fn()
  const onValueChange = vi.fn()
  const root = await mount(
    <Switch native hitSlop={12} nativeProps={{ onChange, onValueChange }} />
  )
  const host = platformHost()
  if (android) {
    await act(async () => host.props.onInputChange({ nativeEvent: { value: 'true' } }))
  } else {
    await act(async () => host.props.onLayout(layout))
    const target = root.find(
      (node) =>
        Object.is(node.type, 'View') &&
        node.props.accessible === false &&
        node.props.onResponderGrant
    )
    await act(async () => {
      target.props.onResponderGrant(pressEvent())
      target.props.onResponderRelease(pressEvent())
    })
  }
  expect(onChange).toHaveBeenCalledOnce()
  const event = onChange.mock.calls[0][0]
  expect(event.nativeEvent).toEqual({ target: 42, value: true })
  expect(event.type).toBe('change')
  expect(event.currentTarget).toBe(42)
  expect(event.isDefaultPrevented()).toBe(false)
  event.preventDefault()
  expect(event.isDefaultPrevented()).toBe(true)
  event.stopPropagation()
  expect(event.isPropagationStopped()).toBe(true)
  event.persist()
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith(true)
})

test('headless switch bindings retain semantic state, actions and values', async () => {
  const semantics = {
    accessibilityState: { busy: true },
    accessibilityActions: [{ name: 'info' }],
    accessibilityValue: { text: 'yes' },
  }
  const read = vi.fn()
  function Headless() {
    const { switchProps } = useSwitch(semantics, [true, vi.fn()], null)
    read(switchProps)
    return null
  }
  await mount(<Headless />)
  expect(read.mock.calls[0][0]).toMatchObject({
    ...semantics,
    accessibilityState: { busy: true, checked: true },
  })
})
