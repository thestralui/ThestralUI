import { createRequire } from 'node:module'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test } from 'vitest'
const load = createRequire(import.meta.url)
test('the prebuilt native bundle and individual packages share theme and portal providers', async () => {
  const native = load('thestralui/native-test') as typeof import('thestralui')
  const core = load('@thestralui/core') as typeof import('@thestralui/core')
  const portal = load('@thestralui/portal') as typeof import('@thestralui/portal')
  const config = native.createThestralUI({
    themes: { light: { background: '#fff' }, dark: { background: '#111' } },
  })
  let tree!: ReactTestRenderer
  function Consumer() {
    return String(core.useThemeName())
  }
  try {
    await act(async () => {
      tree = create(
        <native.ThestralUIProvider config={config} defaultTheme="dark">
          <Consumer />
        </native.ThestralUIProvider>
      )
    })
    expect(JSON.stringify(tree.toJSON())).toContain('dark')
    expect(native.PortalProvider).toBe(portal.PortalProvider)
  } finally {
    await act(async () => tree?.unmount())
  }
})
