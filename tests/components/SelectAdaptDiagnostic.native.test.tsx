import { Adapt } from '@thestralui/ui/components/overlays/adapt/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { act, create } from 'react-test-renderer'
import { afterAll, expect, test, vi } from 'vitest'

// Adapt may choose whether to register diagnostics when the module loads.
vi.hoisted(() => {
  vi.stubEnv('TEST_NATIVE_PLATFORM', 'ios')
  vi.stubEnv('NODE_ENV', 'development')
})
afterAll(() => {
  vi.unstubAllEnvs()
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('a system picker ignores Adapt without reporting a missing target', async () => {
  const error = vi.spyOn(console, 'error')
  const missing = /no target|target registered|useAdaptTarget/i
  async function mount(native: boolean) {
    let tree: ReturnType<typeof create> | undefined
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <Select native={native}>
            <Adapt when>
              <View />
            </Adapt>
            <Select.Item value="a">Alpha</Select.Item>
          </Select>
        </ThestralUIProvider>
      )
    })
    try {
      await act(async () => {
        await new Promise<void>((resolve) => {
          setTimeout(resolve, 10)
        })
      })
      if (native) {
        const [picker] = tree!.root.findAll(
          (n) => typeof n.type === 'string' && n.props.configuration?.kind
        )
        expect(picker.props.configuration.options).toHaveLength(1)
      }
      return error.mock.calls.flat().join(' ')
    } finally {
      await act(async () => tree?.unmount())
    }
  }
  try {
    expect(await mount(true)).not.toMatch(missing)
    error.mockClear()
    expect(await mount(false)).toMatch(missing)
  } finally {
    error.mockRestore()
  }
})
