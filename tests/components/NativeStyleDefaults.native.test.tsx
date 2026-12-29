import * as core from 'thestralui/styling'
import { act, cleanup, render } from '@testing-library/react-native'
import Module, { createRequire } from 'node:module'
import { afterEach, expect, test, vi } from 'vitest'

const registry = {
  isAvailable: vi.fn(() => true),
  link: () => ({ id: 1, unlink() {} }),
  linkTables() {},
  unlink() {},
  applyViewStates: vi.fn<core.NativeStyleEngine['applyViewStates']>(),
  setTableState() {},
  processStyleColors: (props: Record<string, unknown>) => props,
  setStateName() {},
  removeScope() {},
}

const require = createRequire(import.meta.url)

function loadNativeUI(
  available: 'present' | 'unlinked' | 'missing',
  entry = '../../packages/thestralui/dist/cjs/setup/initialize.native.cjs'
) {
  registry.isAvailable.mockReturnValue(available === 'present')
  const requireModule = Module.prototype.require
  Module.prototype.require = function (id) {
    if (
      id === './styling/helpers/nativeStyleEngine.native.cjs' &&
      entry.endsWith('initialize.native.cjs')
    )
      return core
    if (id === '@thestralui/nitro-style-engine') {
      if (available === 'missing')
        throw new Error('NitroModules is missing from this binary')
      return registry
    }
    return requireModule.call(this, id)
  }
  try {
    delete require.cache[require.resolve(entry)]
    const loaded = require(entry)
    if (entry.endsWith('initialize.native.cjs')) loaded.initialize()
    else loaded.createThestralUI({})
  } finally {
    Module.prototype.require = requireModule
  }
}

afterEach(() => {
  cleanup()
  core.setNativeStyleEngine(null)
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

test.each(['present', 'unlinked', 'missing', 'opted out'] as const)(
  'theme updates with the native registry %s',
  async (available) => {
    const warn = vi.spyOn(console, 'warn')
    const error = vi.spyOn(console, 'error')
    const { createThestralUI, getNativeStyleEngine, ThestralUIProvider, Theme, View } =
      core
    loadNativeUI(available === 'opted out' ? 'present' : available)
    expect(registry.isAvailable).toHaveBeenCalledTimes(available === 'missing' ? 0 : 1)
    const config = createThestralUI({
      themes: {
        light: { background: '#eeeeee' },
        light_red: { background: '#ff2222' },
        light_blue: { background: '#2233ff' },
      },
      settings: available === 'opted out' ? { nativeStyleEngine: false } : {},
    })
    expect(getNativeStyleEngine()).toBe(available === 'present' ? registry : null)
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()

    const leaf = <View testID="leaf" backgroundColor="$background" />
    const screen = (name: 'red' | 'blue') => (
      <ThestralUIProvider config={config} defaultTheme="light">
        <Theme name={name}>{leaf}</Theme>
      </ThestralUIProvider>
    )
    const tree = render(screen('red'), { createNodeMock: () => ({}) })
    const before = JSON.stringify(tree.toJSON())
    expect(before).toContain('#ff2222')
    tree.rerender(screen('blue'))
    await act(async () => {})
    if (available === 'present') {
      expect(registry.applyViewStates).toHaveBeenCalledWith([
        expect.objectContaining({
          state: 'light_blue',
          props: expect.objectContaining({ backgroundColor: '#2233ff' }),
        }),
      ])
      expect(JSON.stringify(tree.toJSON())).toBe(before)
    } else {
      expect(JSON.stringify(tree.toJSON())).toContain('#2233ff')
      expect(registry.applyViewStates).not.toHaveBeenCalled()
    }
  }
)

test('the config can opt out of an available native registry', () => {
  const { createThestralUI, getNativeStyleEngine } = core
  createThestralUI({ settings: { nativeStyleEngine: false } })
  loadNativeUI('present')
  expect(getNativeStyleEngine()).toBeNull()
  createThestralUI({ settings: {} })
  expect(getNativeStyleEngine()).toBe(registry)
})

test('the packaged native entry probes the registry automatically', () => {
  loadNativeUI('present', 'thestralui/native')
  expect(registry.isAvailable).toHaveBeenCalledOnce()
})
