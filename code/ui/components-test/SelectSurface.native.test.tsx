import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Select } from '@thestralui/select'
import { type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
const focus = vi.hoisted(() => vi.fn())
vi.hoisted(() => {
  vi.stubEnv('TEST_NATIVE_PLATFORM', 'ios')
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
  AccessibilityInfo: { sendAccessibilityEvent: focus },
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
async function mount(node: ReactNode) {
  const scene = <ThestralUIProvider config={config}>{node}</ThestralUIProvider>
  await act(async () => {
    if (tree) tree.update(scene)
    else
      tree = create(scene, {
        createNodeMock: ({ props }) => ({
          testID: (props as { testID?: string }).testID,
          measure() {},
          measureInWindow() {},
        }),
      })
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  focus.mockClear()
})
function input() {
  return tree!.root.findAll(
    (n) => typeof n.type === 'string' && n.props.configuration?.kind
  )[0]
}
function style(node: ReturnType<typeof input>) {
  return Object.assign({}, ...[node.props.style].flat(Infinity))
}
test('picker layout follows trigger props even after a shorter measurement', async () => {
  const layout = vi.fn()
  await mount(
    <Select native>
      <Select.Trigger width={210} style={{ flexShrink: 1 }} onLayout={layout} />
      <Select.Item value="a">Alpha</Select.Item>
    </Select>
  )
  await act(async () =>
    input().props.onInputSize({ nativeEvent: { width: 74, height: 45 } })
  )
  expect(style(input())).toMatchObject({ width: 210, flexShrink: 1 })
  expect(input().props.onLayout).toBe(layout)
})
