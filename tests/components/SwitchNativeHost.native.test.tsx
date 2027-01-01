import { defaultConfig } from 'thestralui/presets/v6'
import { Platform } from 'react-native'
import {
  createThestralUI,
  getNativeCapabilities,
  ThestralUIProvider,
} from 'thestralui/styling'
import { focusFocusable } from 'thestralui/unstyled'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { DirectionProvider } from 'thestralui/hooks'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

const android = process.env.TEST_NATIVE_PLATFORM === 'android'
vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Switch: 'Switch',
  processColor: (value: unknown) => {
    if (typeof value !== 'string') return value
    if (/^#[a-f0-9]{6}$/i.test(value))
      return 0xff000000 + Number.parseInt(value.slice(1), 16)
    if (/^#[a-f0-9]{8}$/i.test(value))
      return Number.parseInt(value.slice(-2) + value.slice(1, 7), 16)
    return value
  },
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
  await mount(<Switch native nativeProps={colors} />)
  const host = platformHost()
  if (android) {
    expect(host.props.configuration).toMatchObject({
      thumbColor: 0xff123456 | 0,
      trackColor: { false: 0xff000000 | 0, true: 0xffffffff | 0 },
    })
  } else {
    expect(host.props).toMatchObject(colors)
  }
})

if (android) {
  test('platform resources keep their fallback order and partial switch colors omit absent values', async () => {
    const paths = ['?attr/colorPrimary', '@android:color/white']
    const resource = { resource_paths: paths } as never
    await mount(
      <Switch
        native
        nativeProps={{ thumbColor: resource, trackColor: { false: resource } }}
      />
    )
    const config = platformHost().props.configuration
    expect(config.switchColorResources).toEqual({ thumb: paths, false: paths })
    expect(config).not.toHaveProperty('thumbColor')
    expect(config).not.toHaveProperty('trackColor')
  })

  test('custom switch colors preserve local direction and explicit overrides', async () => {
    const root = await mount(
      <DirectionProvider dir="rtl">
        <Switch native nativeProps={{ thumbColor: '#123456' }} />
        <Switch native dir="ltr" nativeProps={{ trackColor: { true: '#123456' } }} />
      </DirectionProvider>
    )
    const switches = root.findAllByType('MaterialInputView' as never)
    expect(switches.map((node) => node.props.configuration)).toMatchObject([
      { kind: 'toggle', direction: 'rtl', thumbColor: 0xff123456 | 0 },
      { kind: 'toggle', direction: 'ltr', trackColor: { true: 0xff123456 | 0 } },
    ])
  })

  test('adding and removing colors keeps the same measured Material switch', async () => {
    const render = (thumbColor?: string) => (
      <ThestralUIProvider config={config}>
        <Switch native defaultChecked nativeProps={{ thumbColor }} />
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = create(render())
    })
    const mounted = tree
    const host = platformHost()
    await act(async () =>
      host.props.onInputSize({ nativeEvent: { width: 52, height: 48 } })
    )
    for (const color of ['#123456', undefined]) {
      await act(async () => mounted.update(render(color)))
      expect(platformHost()).toBe(host)
      expect(host.props.configuration).toMatchObject({ kind: 'toggle', value: 'true' })
      expect(host.props.configuration.thumbColor).toBe(color ? 0xff123456 | 0 : undefined)
      expect(host.props.style[0]).toMatchObject({ width: 52, height: 48 })
    }
  })
}

if (!android) {
  test('a glass switch receives its thumb tint after UIKit has laid out the track', async () => {
    const originalVersion = Platform.Version
    Object.assign(Platform, { Version: 26 })
    const expo = (globalThis as any).expo
    const modules = expo.modules
    expo.modules = {
      ...modules,
      ThestralGlass: { ...modules.ThestralGlass, liquidGlassActive: true },
    }
    try {
      await mount(
        <Switch native defaultChecked nativeProps={{ trackColor: { true: '#b8e4f5' } }} />
      )
      expect(getNativeCapabilities()).toMatchObject({
        liquidGlassActive: true,
        version: 26,
      })
      const control = platformHost()
      expect(control.props.thumbColor).toBeUndefined()
      await act(async () =>
        control.props.onLayout({
          nativeEvent: { layout: { x: 0, y: 0, width: 64, height: 28 } },
        })
      )
      expect(platformHost()).toBe(control)
      expect(control.props.thumbColor).toBe('#000000')
    } finally {
      Object.assign(Platform, { Version: originalVersion })
      expo.modules = modules
    }
  })

  test('the iOS thumb contrasts with the current track and resets with system colors', async () => {
    const trackColor = { true: '#b8e4f5', false: '#203566' }
    const scene = (checked: boolean, colors?: typeof trackColor) => (
      <ThestralUIProvider config={config}>
        <Switch native checked={checked} nativeProps={{ trackColor: colors }} />
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = create(scene(true, trackColor))
    })
    expect(platformHost().props.thumbColor).toBe('#000000')
    await act(async () => tree.update(scene(false, trackColor)))
    expect(platformHost().props.thumbColor).toBe('#ffffff')
    await act(async () => tree.update(scene(true, { ...trackColor, true: '#ff0000' })))
    expect(platformHost().props.thumbColor).toBe('#000000')
    await act(async () =>
      tree.update(
        <ThestralUIProvider config={config}>
          <Switch
            native
            checked
            nativeProps={{
              trackColor: { true: '#ffffff40' },
              ios_backgroundColor: '#132452',
            }}
          />
        </ThestralUIProvider>
      )
    )
    expect(platformHost().props.thumbColor).toBe('#ffffff')
    const dynamic = { light: 0xff121931, dark: 0xfff0ffff, highContrastLight: 0xffffffff }
    await act(async () =>
      tree.update(scene(true, { ...trackColor, true: { dynamic } as never }))
    )
    expect(platformHost().props.thumbColor.dynamic).toEqual({
      light: '#ffffff',
      dark: '#000000',
      highContrastLight: '#000000',
      highContrastDark: '#000000',
    })
    await act(async () => tree.update(scene(true)))
    expect(platformHost().props.thumbColor).toBeUndefined()
  })
}
