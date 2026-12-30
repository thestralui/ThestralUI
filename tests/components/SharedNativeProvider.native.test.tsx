import { createRequire } from 'node:module'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test } from 'vitest'
const load = createRequire(import.meta.url)
test('the prebuilt native bundle and individual packages share theme and portal providers', async () => {
  const native = load('@thestralui/test-native/entry') as typeof import('thestralui')
  const core = load('thestralui/styling') as typeof import('thestralui/styling')
  const portal = load('thestralui/unstyled') as typeof import('thestralui/unstyled')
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
