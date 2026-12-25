import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { getNativeCapabilities } from '@thestralui/constants'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { Checkbox, RadioGroup } from 'thestralui'
import { afterEach, expect, test, vi } from 'vitest'

vi.hoisted(() => {
  const platform = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
  vi.stubEnv('TEST_NATIVE_PLATFORM', platform)
  require('react-native').Platform.OS = platform
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = getNativeCapabilities().platform === 'android'
let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
})
async function controls(props: Record<string, unknown> = {}) {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <Checkbox native checked {...props} />
        <RadioGroup native gap={8} defaultValue="second">
          <RadioGroup.Item value="first" {...props} />
          <RadioGroup.Item value="second" {...props} />
          <RadioGroup.Item value="third" {...props} />
        </RadioGroup>
      </ThestralUIProvider>
    )
  })
  return tree.root.findAllByType(
    (android ? 'MaterialInputView' : 'SystemInputView') as never
  )
}
test.each(['checkbox', 'radio'])(
  'the system %s owns its mark and receives its native frame',
  async (kind) => {
    const hosts = (await controls()).filter(
      (n) =>
        n.props.configuration.kind ===
        (kind === 'checkbox' ? 'checkbox' : android ? 'radio' : 'inline')
    )
    expect(hosts).toHaveLength(kind === 'checkbox' ? 1 : 3)
    for (const host of hosts) {
      const style = () => Object.assign({}, ...[host.props.style].flat(Infinity))
      expect(style().height).toBe(android ? 48 : 44)
      if (android || kind === 'checkbox') expect(style().width).toBe(48)
      expect(style().borderWidth).toBeUndefined()
      expect(style().borderTopWidth).toBeUndefined()
      expect(style().backgroundColor).toBeUndefined()
      await act(async () =>
        host.props.onInputSize({ nativeEvent: { height: 60, width: 72 } })
      )
      expect(style().height).toBe(60)
      if (android || kind === 'checkbox') expect(style().width).toBe(72)
    }
  }
)
test('the author can position and size skinned system choices', async () => {
  const all = await controls({
    width: 124,
    height: 55,
    marginLeft: 7,
    style: { marginRight: 6 },
  })
  expect(all).toHaveLength(4)
  for (const host of all) {
    const style = Object.assign({}, ...[host.props.style].flat(Infinity))
    expect(style).toMatchObject({ width: 124, height: 55, marginLeft: 7, marginRight: 6 })
  }
})
