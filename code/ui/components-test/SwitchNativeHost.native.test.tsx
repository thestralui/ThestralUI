import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { focusFocusable } from '@thestralui/focusable'
import { Switch } from '@thestralui/switch'
import { DirectionProvider } from '@thestralui/use-direction'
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
const focus = vi.fn()
let tree: ReactTestRenderer
const mount = async (child: React.ReactNode) => {
  await act(async () => {
    tree = create(<ThestralUIProvider config={config}>{child}</ThestralUIProvider>, {
      createNodeMock: () => ({ focus }),
    })
  })
  return tree.root
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  focus.mockClear()
})
const platformHost = () =>
  tree.root.find(
    (node) =>
      typeof node.type === 'string' &&
      (android
        ? Object.is(node.type, 'MaterialInputView')
        : Object.is(node.type, 'Switch'))
  )

test('a focus-only request targets the OS control without editing the value', async () => {
  const change = vi.fn()
  await mount(<Switch native id="notify" onCheckedChange={change} />)
  await act(async () => focusFocusable('notify', true))
  expect(focus).toHaveBeenCalledOnce()
  expect(change).not.toHaveBeenCalled()
})
test('layout, visibility and authored styles reach the native host', async () => {
  await mount(
    <Switch
      native
      display="none"
      alignSelf="center"
      style={{ marginLeft: 7 }}
      nativeProps={{ style: { marginRight: 8 } }}
    />
  )
  expect(Object.assign({}, ...[platformHost().props.style].flat(Infinity))).toMatchObject(
    { display: 'none', alignSelf: 'center', marginLeft: 7, marginRight: 8 }
  )
})
test('native navigation, focus and responder props survive the adapter', async () => {
  const onFocus = vi.fn()
  const onResponderMove = vi.fn()
  await mount(<Switch native {...{ onFocus, onResponderMove, nextFocusRight: 31 }} />)
  expect(platformHost().props).toMatchObject({
    onFocus,
    onResponderMove,
    nextFocusRight: 31,
  })
})
test('name, hint, accessibility actions and hiding reach the OS control', async () => {
  const accessibilityActions = [{ name: 'describe' }]
  const onAccessibilityAction = vi.fn()
  await mount(
    <Switch
      native
      accessibilityHint="Notifications"
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={onAccessibilityAction}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      accessibilityRole="button"
    />
  )
  expect(platformHost().props).toMatchObject({
    accessibilityHint: 'Notifications',
    accessibilityActions,
    onAccessibilityAction,
    accessibilityElementsHidden: true,
    importantForAccessibility: 'no-hide-descendants',
    accessibilityRole: 'button',
  })
})
test('the OS control retains its external label reference', async () => {
  await mount(<Switch native accessibilityLabelledBy="sound" />)
  const props = platformHost().props
  expect(android ? props.configuration.labelledBy : props.accessibilityLabelledBy).toBe(
    'sound'
  )
})

test('explicit track and thumb colors reach the native switch', async () => {
  const colors = {
    thumbColor: '#123456',
    trackColor: { false: '#000000', true: '#ffffff' },
  }
  const root = await mount(<Switch native nativeProps={colors} />)
  const host = root.find(
    (node) =>
      typeof node.type === 'string' &&
      (String(node.type) === 'Switch' || String(node.type) === 'MaterialInputView')
  )
  expect(host.props.configuration ?? host.props).toMatchObject(colors)
})

if (android) {
  test('custom switch colors preserve local direction and explicit overrides', async () => {
    const root = await mount(
      <DirectionProvider dir="rtl">
        <Switch native nativeProps={{ thumbColor: '#123456' }} />
        <Switch native dir="ltr" nativeProps={{ trackColor: { true: '#123456' } }} />
      </DirectionProvider>
    )
    const switches = root.findAllByType('Switch' as never)
    expect(
      switches.map(
        (node) => Object.assign({}, ...[node.props.style].flat(Infinity)).direction
      )
    ).toEqual(['rtl', 'ltr'])
  })
}
