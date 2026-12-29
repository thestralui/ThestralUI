import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Select } from '@thestralui/select'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('hardware focus reaches enabled options and excludes disabled rows', async () => {
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <Select open>
          <Select.Viewport>
            <Select.Item value="a" testID="a">
              One
            </Select.Item>
            <Select.Item value="b" testID="b" disabled>
              Two
            </Select.Item>
          </Select.Viewport>
        </Select>
      </ThestralUIProvider>
    )
  })
  try {
    const option = (id: string) =>
      tree.root.find((n) => typeof n.type === 'string' && n.props.testID === id).props
    expect(option('a').tabIndex).toBe(0)
    expect(option('b').tabIndex).not.toBe(0)
  } finally {
    await act(async () => tree.unmount())
  }
})
