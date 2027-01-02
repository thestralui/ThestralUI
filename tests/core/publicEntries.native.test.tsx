import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, test, vi } from 'vitest'

const require = createRequire(import.meta.url)
const manifest = JSON.parse(
  readFileSync(require.resolve('thestralui/package.json'), 'utf8')
)
const entries = Object.keys(manifest.exports)
  .filter((key) => key !== './package.json' && !key.endsWith('.css'))
  .map((key) => manifest.name + key.slice(1))

// Loading a component must work before createThestralUI installs host bindings.
// Start a fresh module graph for each entry, then exercise the shared graph.
test.each(entries)('loads the native %s entry in isolation', async (entry) => {
  vi.resetModules()
  const api = await import(/* @vite-ignore */ entry)
  expect(Object.keys(api).length).toBeGreaterThan(0)
})

test('all native entries share a single module graph before setup', async () => {
  vi.resetModules()
  const modules = await Promise.all(
    entries.map((entry) => import(/* @vite-ignore */ entry))
  )
  expect(entries).toHaveLength(113)
  expect(modules).toHaveLength(entries.length)
  for (const [index, entry] of entries.entries()) {
    expect(await import(/* @vite-ignore */ entry)).toBe(modules[index])
  }
})

test('constructs both system color palettes before native setup', async () => {
  const systemColors = vi.fn((dark: boolean) => ({
    systemLabel: dark ? '#eeeeee' : '#111111',
  }))
  try {
    for (const platform of ['ios', 'android'] as const) {
      vi.resetModules()
      vi.stubGlobal('expo', { modules: { ThestralMaterialControls: { systemColors } } })
      vi.doMock('react-native', async (load) => {
        const host = await load<typeof import('react-native')>()
        return { ...host, Platform: { ...host.Platform, OS: platform } }
      })
      const { systemColorTokens } = await import('thestralui/glass/native')
      const dark = systemColorTokens('dark')
      const light = systemColorTokens('light')
      if (platform === 'ios') {
        expect(dark.systemLabel).toEqual({ semantic: ['labelColor'] })
        expect(light.systemSurface).toEqual({ semantic: ['systemBackgroundColor'] })
        expect(systemColors).not.toHaveBeenCalled()
      } else {
        expect(dark.systemLabel).toBe('#eeeeee')
        expect(light.systemLabel).toBe('#111111')
        expect(systemColors.mock.calls).toEqual([[true], [false]])
      }
    }
  } finally {
    vi.doUnmock('react-native')
    vi.unstubAllGlobals()
    vi.resetModules()
  }
})
