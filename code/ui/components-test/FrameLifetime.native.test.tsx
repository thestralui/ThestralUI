import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { useState } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

test('a production optimized view retains the editor across passThrough changes', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let mounts = 0
  function Editor() {
    const [id] = useState(() => ++mounts)
    return <View testID={'editor-' + id} />
  }
  const show = (passThrough: boolean) => (
    <ThestralUIProvider config={config}>
      <View passThrough={passThrough}>
        <Editor />
      </View>
    </ThestralUIProvider>
  )
  let scene!: ReactTestRenderer
  try {
    vi.stubEnv('NODE_ENV', 'production')
    await act(async () => {
      scene = create(show(false))
    })
    expect(scene.root.findAllByType('RCTView' as never).length).toBeGreaterThan(0)
    await act(async () => scene.update(show(true)))
    await act(async () => scene.update(show(false)))
    expect(mounts).toBe(1)
  } finally {
    vi.unstubAllEnvs()
    await act(async () => scene?.unmount())
  }
})
