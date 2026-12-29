import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, test, vi } from 'vitest'

const require = createRequire(import.meta.url)
const manifest = JSON.parse(
  readFileSync(require.resolve('thestralui/package.json'), 'utf8')
)
const entries = Object.keys(manifest.exports)
  .filter((key) => manifest.exports[key]['react-native'])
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
  expect(modules).toHaveLength(entries.length)
  for (const [index, entry] of entries.entries()) {
    expect(await import(/* @vite-ignore */ entry)).toBe(modules[index])
  }
})
