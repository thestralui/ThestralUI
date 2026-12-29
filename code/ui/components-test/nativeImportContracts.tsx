import { getRuntime } from '../../core/native/src/runtime'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { Module } from 'node:module'
import { join } from 'node:path'
import { act, create } from 'react-test-renderer'
import { afterAll, expect, onTestFinished, test, vi } from 'vitest'
import {
  collectNativeFailures,
  expectRedactedRenderFailure,
  nativeFailureSignal,
} from './nativeControlDiagnostics'

// Discover the actual package exports, including the umbrella's subpaths and
// the standalone action, presentation, navigation and same-style entries.
const ui = join(import.meta.dirname, '..')
const entries = readdirSync(ui).flatMap((directory) => {
  const manifest = join(ui, directory, 'package.json')
  if (!existsSync(manifest)) return []
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'))
  return Object.keys(pkg.exports ?? {})
    .filter((key) => pkg.exports[key]?.['react-native'])
    .map((key) => {
      const target = pkg.exports[key]['react-native']
      return {
        name: pkg.name + key.slice(1),
        path: join(ui, directory, target.default ?? target),
      }
    })
})

const platform = process.env.TEST_NATIVE_PLATFORM ?? 'ios'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  UIManager: { hasViewManagerConfig: () => false },
  I18nManager: { isRTL: false },
  useWindowDimensions: () => ({ width: 393, height: 852, scale: 3, fontScale: 1 }),
  useColorScheme: () => 'light',
  unstable_batchedUpdates: (update: () => void) => update(),
}))

const modules = {}
const registry = vi.fn(() => modules)
const getViewConfig = vi.fn()
const unlinkedExpo = {
  get modules() {
    return registry()
  },
  getViewConfig,
}
vi.stubGlobal('expo', unlinkedExpo)
afterAll(() => {
  vi.unstubAllGlobals()
})

test.each(entries)(
  '$name imports without consulting the native registry',
  async ({ path }) => {
    await import(/* @vite-ignore */ path)
    expect(registry).not.toHaveBeenCalled()
    expect(getViewConfig).not.toHaveBeenCalled()
  }
)

test('the public entries expose the same styled components before any host is linked', async () => {
  const { Glass, GlassButton, styled } = await import('thestralui')
  await import('@thestralui/native')
  await import('@thestralui/constants')
  await import('@thestralui/core')
  await import('@thestralui/web')
  await import('@thestralui/helpers')
  await import('@thestralui/helpers-thestralui/ControlSymbol')
  await import('@thestralui/glass/native')
  await import('@thestralui/sheet')
  await import('@thestralui/toast')
  await import('@thestralui/select')
  expect(Glass).toBe((await import('@thestralui/glass')).Glass)
  expect(GlassButton).toBe((await import('@thestralui/glass/action')).GlassButton)
  for (const Control of [Glass, Glass.Group, GlassButton]) {
    expect(Control).toHaveProperty('staticConfig')
    expect(styled(Control, { displayName: 'Custom' }).staticConfig).toBeDefined()
  }
  expect(registry).not.toHaveBeenCalled()
  expect(getViewConfig).not.toHaveBeenCalled()
})

test('native controls report their own missing host on render', async () => {
  const { ThestralUIProvider, createThestralUI, Glass, GlassButton, Button } =
    await import('thestralui')
  const { getDefaultThestralUIConfig } = await import('@thestralui/config-default')
  const { getNativeCapabilities } = await import('@thestralui/constants')
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const { Toast } = await import('@thestralui/toast')
  const { Sheet } = await import('@thestralui/sheet')
  const { Select } = await import('@thestralui/select')
  const { Popover } = await import('@thestralui/popover')
  const { Dialog } = await import('@thestralui/dialog')
  const { Menu } = await import('@thestralui/menu')
  const { ContextMenu } = await import('@thestralui/context-menu')
  const { version } = getNativeCapabilities()
  const android = platform === 'android'
  const surface = android
    ? 'ThestralMaterialControls'
    : version >= 26
      ? 'ExpoGlassEffect'
      : 'ThestralGlass'
  async function expectMissing(
    element: React.ReactElement,
    control: string,
    message: string
  ) {
    await expect(
      act(async () => {
        create(
          <ThestralUIProvider config={config} defaultTheme="light">
            {element}
          </ThestralUIProvider>
        )
      })
    ).rejects.toThrow(`[ThestralUI] ${control} on ${platform}: ${message}`)
  }

  const missing = (name: string) =>
    `Missing native module ${name}. Link it and rebuild the app.`
  await expectMissing(<Glass />, 'Glass', missing(surface))
  await expectMissing(
    <Button native>Save</Button>,
    'Button',
    missing(android ? 'ThestralMaterialControls' : 'ThestralGlass')
  )
  await expectMissing(
    <GlassButton title="Save" />,
    'GlassButton',
    missing(android ? 'ThestralMaterialControls' : 'ThestralGlass')
  )
  await expectMissing(
    <Select native value="a">
      <Select.Trigger>
        <Select.Value />
      </Select.Trigger>
      <Select.Content>
        <Select.Viewport>
          <Select.Item value="a">
            <Select.ItemText>Home</Select.ItemText>
          </Select.Item>
        </Select.Viewport>
      </Select.Content>
    </Select>,
    'Select',
    missing(android ? 'ThestralMaterial' : 'ThestralGlass')
  )
  await expectMissing(
    <Sheet native defaultOpen>
      {null}
    </Sheet>,
    'Sheet',
    android
      ? 'Missing native host react-native-screens.RNSFormSheetHost. Link the native module and rebuild the app.'
      : missing('ThestralPresentation')
  )
  await expectMissing(
    <Popover native open anchorID="trigger">
      <Popover.Content />
    </Popover>,
    'Popover',
    missing(android ? 'ThestralMaterialControls' : 'ThestralPresentation')
  )
  await expectMissing(
    <Dialog native open>
      <Dialog.Content />
    </Dialog>,
    'Dialog',
    missing(android ? 'ThestralMaterialControls' : 'ThestralPresentation')
  )
  const missingAdapter =
    'Missing native module NativeMenuAdapter. Register Expo UI or Zeego before mounting native menus.'
  await expectMissing(<Menu native />, 'Menu', missingAdapter)
  await expectMissing(<ContextMenu native />, 'ContextMenuRoot', missingAdapter)
  await expectMissing(
    <Toast native>{null}</Toast>,
    'Toast',
    android
      ? missing('ThestralMaterialControls')
      : "Missing native module Burnt. Import '@thestralui/native/setup-burnt' and rebuild the app."
  )
})

test('production multiple Select leaves no labels or press targets without its native checkboxes', async () => {
  // The first production failure is replayed to later listeners on the same registry.
  vi.resetModules()
  vi.stubGlobal('expo', { modules: {} })
  const report = vi.spyOn(console, 'error').mockImplementation(() => {})
  let tree: ReturnType<typeof create> | undefined
  try {
    const { Select } = await import('@thestralui/select')
    const { ThestralUIProvider, createThestralUI } = await import('@thestralui/core')
    const { getDefaultThestralUIConfig } = await import('@thestralui/config-default')
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    vi.stubEnv('NODE_ENV', 'production')
    const failures = await collectNativeFailures()
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Select native multiple defaultValue={['a']}>
            <Select.Item value="a">Home</Select.Item>
            <Select.Item value="b">Work</Select.Item>
          </Select>
        </ThestralUIProvider>
      )
    })
    const bridge = platform === 'android' ? 'ThestralMaterial' : 'ThestralGlass'
    expect(failures).toEqual([
      `[ThestralUI] Checkbox on ${platform}: Missing native module ${bridge}. Link it and rebuild the app.`,
    ])
    expectRedactedRenderFailure(report.mock.calls)
    expect(tree!.toJSON()).toBeNull()
  } finally {
    await act(async () => tree?.unmount())
    report.mockRestore()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.resetModules()
  }
})

test('a linked CommandScope gives a flex-only navigator the full screen', async () => {
  vi.resetModules()
  vi.stubGlobal('expo', { modules: { ThestralBehaviours: {} } })
  let tree: ReturnType<typeof create> | undefined
  try {
    const { CommandScope } = await import('../glass/src/PlatformBehaviours.native')
    const { View } = await import('react-native')
    const navigator = <View testID="navigator" style={{ flex: 1 }} />
    await act(async () => {
      tree = create(<CommandScope commands={[]}>{navigator}</CommandScope>)
    })
    const scope = tree!.root.find((node) => String(node.type) === 'CommandScopeView')
    expect(scope.props.children).toBe(navigator)
    expect(scope.props.style).toMatchObject({ flex: 1 })
  } finally {
    await act(async () => tree?.unmount())
    vi.unstubAllGlobals()
    vi.resetModules()
  }
})

test.each(['module', 'view', 'loader'])(
  'production names each affected control once when a shared native %s is missing',
  async (missing) => {
    vi.resetModules()
    const bridge = platform === 'android' ? 'ThestralMaterial' : 'ThestralGlass'
    const view = platform === 'android' ? 'MaterialInputView' : 'SystemInputView'
    const lookup = vi.fn(() => (missing === 'view' ? null : {}))
    vi.stubGlobal('expo', {
      modules: missing === 'module' ? {} : { [bridge]: {} },
      getViewConfig: lookup,
    })
    const { controlHost } = await import('@thestralui/native')
    const load = vi.fn(() => {
      throw new Error('View manager unavailable')
    })
    const original = Module.prototype.require
    const hook = vi.spyOn(Module.prototype, 'require').mockImplementation(function (
      this: Module,
      id: string
    ) {
      return id === 'expo-modules-core'
        ? { requireNativeViewManager: load }
        : original.call(this, id)
    })
    const report = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      if (missing === 'loader') {
        for (const name of ['Select', 'Slider'] as const)
          expect(() => controlHost(name)).toThrow(
            `[ThestralUI] ${name} on ${platform}: Could not load ${bridge}.${view}`
          )
        expect(load).toHaveBeenCalledTimes(2)
        load.mockClear()
      }
      vi.stubEnv('NODE_ENV', 'production')
      const failures = await collectNativeFailures()
      for (const name of ['Select', 'Slider', 'Select', 'Slider'] as const)
        expect(controlHost(name)).toBeNull()
      expect(lookup).toHaveBeenCalledTimes(missing === 'module' ? 0 : 1)
      expect(load).toHaveBeenCalledTimes(missing === 'loader' ? 1 : 0)
      const key = missing === 'module' ? bridge : bridge + '.' + view
      const reason =
        missing === 'loader'
          ? `Could not load ${key}. Link and rebuild the app. Error: View manager unavailable`
          : `Missing native module ${key}. Link it and rebuild the app.`
      expect(failures).toEqual([
        `[ThestralUI] Select on ${platform}: ${reason}`,
        `[ThestralUI] Slider on ${platform}: ${reason}`,
      ])
      expect(report.mock.calls).toEqual([[nativeFailureSignal], [nativeFailureSignal]])
    } finally {
      report.mockRestore()
      hook.mockRestore()
      vi.unstubAllEnvs()
      vi.unstubAllGlobals()
      vi.resetModules()
    }
  }
)

// The setup entries use synchronous require for optional peers. Vitest module
// factories only intercept imports, so count those requires at the Node boundary.
function mockSetupPeers(missing?: 'expo-ui' | 'zeego') {
  vi.resetModules()
  // Startup failures replay to new listeners on the same native registry.
  // Give each peer scenario its own unlinked application instance.
  vi.stubGlobal('expo', { modules: {}, getViewConfig })
  vi.stubGlobal(Symbol.for('thestralui.runtime'), {
    ...getRuntime(),
    systemUi: undefined,
  })
  vi.stubGlobal('__thestralui_burnt__', undefined)
  vi.stubGlobal('__thestralui_native_burnt_setup', undefined)
  const toast = vi.fn()
  const peers = {
    burnt: vi.fn(() => ({ toast })),
    '@expo/ui/community/menu': vi.fn(() => ({ MenuView: () => null })),
    '@expo/ui/swift-ui': vi.fn(() => ({})),
    '@expo/ui/swift-ui/modifiers': vi.fn(() => ({})),
    'zeego/dropdown-menu': vi.fn(() => ({})),
    'zeego/context-menu': vi.fn(() => ({})),
  }
  const original = Module.prototype.require
  const hook = vi.spyOn(Module.prototype, 'require').mockImplementation(function (
    this: Module,
    id: string
  ) {
    if (!Object.hasOwn(peers, id)) return original.call(this, id)
    const peer = peers[id as keyof typeof peers]()
    if (
      (missing === 'expo-ui' && id.startsWith('@expo/ui/')) ||
      (missing === 'zeego' && id.startsWith('zeego/'))
    ) {
      throw new Error('Cannot find module ' + id)
    }
    return peer
  })
  onTestFinished(() => {
    hook.mockRestore()
    vi.unstubAllGlobals()
    vi.resetModules()
  })
  return { peers, toast }
}

test.each(['expo-ui', 'zeego'])(
  'native menu and toast setup imports defer optional peers until use (%s)',
  async (adapter) => {
    const { peers, toast } = mockSetupPeers()
    const { usesNativeMenus, getNativeMenuAdapter, getBurnt } =
      await import('@thestralui/native')
    registry.mockClear()
    getViewConfig.mockClear()
    if (adapter === 'expo-ui') await import('@thestralui/native/setup-expo-ui-menu')
    else await import('@thestralui/native/setup-zeego')
    await import('@thestralui/native/setup-burnt')
    expect(usesNativeMenus()).toBe(true)
    expect(registry).not.toHaveBeenCalled()
    expect(getViewConfig).not.toHaveBeenCalled()
    for (const peer of Object.values(peers)) expect(peer).not.toHaveBeenCalled()

    const menu = getNativeMenuAdapter()
    expect(menu?.name).toBe(adapter)
    expect(getNativeMenuAdapter()).toBe(menu)
    const expo = adapter === 'expo-ui'
    expect(peers['@expo/ui/community/menu']).toHaveBeenCalledTimes(
      expo && platform === 'android' ? 1 : 0
    )
    expect(peers['@expo/ui/swift-ui']).toHaveBeenCalledTimes(
      expo && platform === 'ios' ? 1 : 0
    )
    expect(peers['@expo/ui/swift-ui/modifiers']).toHaveBeenCalledTimes(
      expo && platform === 'ios' ? 1 : 0
    )
    expect(peers['zeego/dropdown-menu']).toHaveBeenCalledTimes(expo ? 0 : 1)
    expect(peers['zeego/context-menu']).toHaveBeenCalledTimes(expo ? 0 : 1)
    expect(peers.burnt).not.toHaveBeenCalled()
    getBurnt().state.toast!({ title: 'Saved' })
    expect(toast).toHaveBeenCalledWith({ title: 'Saved' })
    expect(getBurnt().isEnabled).toBe(true)
    expect(peers.burnt).toHaveBeenCalledTimes(1)
  }
)

test('conflicting menu adapters fail on every request without publishing the first', async () => {
  mockSetupPeers()
  const { getNativeMenuAdapter, requireNativeMenu } = await import('@thestralui/native')
  await import('@thestralui/native/setup-expo-ui-menu')
  await import('@thestralui/native/setup-zeego')
  const conflict = 'A native menu adapter named "expo-ui" is already registered.'
  expect(getNativeMenuAdapter).toThrow(conflict)
  expect(getNativeMenuAdapter).toThrow(conflict)
  expect(() => requireNativeMenu('Menu')).toThrow(conflict)
})

test.each(['expo-ui', 'zeego'] as const)(
  'a missing configured %s peer fails on every request even with another adapter',
  async (missing) => {
    mockSetupPeers(missing)
    const { getNativeMenuAdapter, requireNativeMenu } = await import('@thestralui/native')
    await import('@thestralui/native/setup-expo-ui-menu')
    await import('@thestralui/native/setup-zeego')
    const peer = missing === 'expo-ui' ? '@expo/ui' : 'zeego'
    const message = `Missing native module NativeMenuAdapter. Link the configured ${peer} peer and rebuild the app.`
    expect(getNativeMenuAdapter).toThrow(message)
    expect(getNativeMenuAdapter).toThrow(message)
    expect(() => requireNativeMenu('ContextMenuRoot')).toThrow(
      `[ThestralUI] ContextMenuRoot on ${platform}: ${message}`
    )
  }
)

test('production reports a missing configured menu peer once and never falls through to another', async () => {
  const { peers } = mockSetupPeers('expo-ui')
  const report = vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubEnv('NODE_ENV', 'production')
  try {
    const { getNativeMenuAdapter, requireNativeMenu } = await import('@thestralui/native')
    await import('@thestralui/native/setup-expo-ui-menu')
    await import('@thestralui/native/setup-zeego')
    const failures = await collectNativeFailures()
    expect(requireNativeMenu('Menu')).toBeNull()
    expect(getNativeMenuAdapter()).toBeNull()
    expect(requireNativeMenu('ContextMenuRoot')).toBeNull()
    expect(peers['zeego/dropdown-menu']).not.toHaveBeenCalled()
    expect(failures).toEqual([
      `[ThestralUI] Menu on ${platform}: Missing native module NativeMenuAdapter. Link the configured @expo/ui peer and rebuild the app.`,
    ])
    expect(report).toHaveBeenCalledExactlyOnceWith(nativeFailureSignal)
  } finally {
    report.mockRestore()
    vi.unstubAllEnvs()
  }
})
