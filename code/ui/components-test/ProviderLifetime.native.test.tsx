import {
  createThestralUI,
  ComponentContext,
  ThestralUIProvider,
  useConfiguration,
} from '@thestralui/core'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { getSafeArea } from '@thestralui/native'
import { expect, test, vi } from 'vitest'
import Renderer, { act } from 'react-test-renderer'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('embedded providers inherit menu ownership and attach late inset trackers', async () => {
  const hold = { current: true }
  const safe = getSafeArea()
  const original = { ...safe.state }
  const tracker = vi.fn(() => ({ top: 1, right: 2, bottom: 3, left: 4 }))
  function Probe() {
    expect.soft(useConfiguration().androidMenuHold).toBe(hold)
    return null
  }
  let tree!: Renderer.ReactTestRenderer
  try {
    await act(async () => {
      tree = Renderer.create(
        <ComponentContext.Provider androidMenuHold={hold}>
          <ThestralUIProvider config={config}>
            <Probe />
          </ThestralUIProvider>
        </ComponentContext.Provider>
      )
    })
    expect(tracker).not.toHaveBeenCalled()
    await act(async () =>
      safe.set({ didSetup: true, enabled: true, useSafeAreaInsets: tracker })
    )
    expect(tracker).toHaveBeenCalled()
  } finally {
    await act(async () => {
      tree?.unmount()
      safe.set(original)
    })
  }
})
