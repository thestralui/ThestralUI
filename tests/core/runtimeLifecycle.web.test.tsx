process.env.THESTRALUI_TARGET = 'web'

import { render } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { runtime } from '@thestralui/ui/styling/config'
import {
  ThestralUIProvider,
  type Token,
  View,
  createThestralUI,
  getThemeProviderChainSizes,
  style,
  stylePieceSymbol,
  styled,
} from 'thestralui/styling'

const Surface = styled(View, { backgroundColor: 'red' })

test('declaring styles does not run an application callback or compile a piece', () => {
  vi.stubEnv('NODE_ENV', 'development')
  try {
    const map = vi.fn((width: number) => ({ width }))
    styled.dynamic<number>(map)
    const piece = style({ width: 12 })
    expect(map).not.toHaveBeenCalled()
    expect(piece[stylePieceSymbol].byKey).toEqual({})
  } finally {
    vi.unstubAllEnvs()
  }
})

test('setup owns one input subscription and releases it on dispose', () => {
  runtime().dispose()
  const add = vi.spyOn(window, 'addEventListener')
  const remove = vi.spyOn(window, 'removeEventListener')
  try {
    createThestralUI(getDefaultThestralUIConfig('web'))
    createThestralUI(getDefaultThestralUIConfig('web'))
    const subscriptions = add.mock.calls.filter(([type]) => type === 'touchcancel')
    expect(subscriptions).toHaveLength(1)
    runtime().dispose()
    expect(remove).toHaveBeenCalledWith('touchcancel', subscriptions[0][1])
    expect(runtime().config).toBeUndefined()
  } finally {
    add.mockRestore()
    remove.mockRestore()
  }
})

test('an existing component uses the next setup across independent provider roots', () => {
  const defaults = getDefaultThestralUIConfig('web')
  const mount = (defaultPosition: 'static' | 'relative') => {
    const config = createThestralUI({
      ...defaults,
      settings: { ...defaults.settings, defaultPosition },
    })
    const root = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Surface testID="surface" />
      </ThestralUIProvider>
    )
    const element = root.container.querySelector('[data-testid="surface"]')!
    return { ...root, position: getComputedStyle(element).position }
  }
  const first = mount('static')
  expect(first.position).not.toBe('relative')
  first.unmount()
  runtime().dispose()
  const next = mount('relative')
  expect(next.position).toBe('relative')
  const owners = getThemeProviderChainSizes().parents
  expect(owners).toBeGreaterThan(0)
  const other = mount('relative')
  expect(getThemeProviderChainSizes().parents).toBeGreaterThan(owners)
  other.unmount()
  expect(getThemeProviderChainSizes().parents).toBe(owners)
  next.unmount()
  expect(getThemeProviderChainSizes().parents).toBe(0)
})

test('another module copy shares the realm and refuses an incompatible owner', async () => {
  const current = runtime()
  vi.resetModules()
  const second = await import('@thestralui/ui/styling/config')
  expect(second.runtime()).toBe(current)
  const realm = globalThis as Record<symbol, unknown>
  const key = Symbol.for('thestralui.runtime')
  try {
    realm[key] = { version: 2 }
    expect(() => second.runtime()).toThrow('Incompatible ThestralUI runtime')
  } finally {
    realm[key] = current
  }
})

test('an ESM provider supplies the theme to a CommonJS hook and shares imperative config reads', async () => {
  const { createRequire } = await import('node:module')
  const require = createRequire(import.meta.url)
  const { useThemeName } =
    require('@thestralui/ui/styling/theme/useThemeName') as typeof import('@thestralui/ui/styling/theme/useThemeName')
  const { getConfig, getTokenValue } =
    require('@thestralui/ui/styling/config') as typeof import('@thestralui/ui/styling/config')
  expect(require.resolve('@thestralui/ui/styling/theme/useThemeName')).toMatch(/\.cjs$/)
  const defaults = getDefaultThestralUIConfig('web')
  const config = createThestralUI(defaults)
  const Probe = () => <output>{useThemeName()}</output>
  const scene = (name: 'light' | 'dark') => (
    <ThestralUIProvider config={config} defaultTheme={name}>
      <Probe />
    </ThestralUIProvider>
  )
  expect(getConfig()).toBe(config)
  expect(getTokenValue('1' as Token, 'size')).toBe(defaults.tokens.size[1].val)
  const view = render(scene('dark'))
  try {
    expect(view.container.querySelector('output')?.textContent).toBe('dark')
    view.rerender(scene('light'))
    expect(view.container.querySelector('output')?.textContent).toBe('light')
    expect(getConfig()).toBe(config)
  } finally {
    view.unmount()
  }
})
