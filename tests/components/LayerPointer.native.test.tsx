import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

test('native submenu pointer leave works on a measured host without a DOM dataset', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const leave = vi.fn()
  let tree!: ReactTestRenderer
  const host = {
    measure() {},
    measureInWindow() {},
    getBoundingClientRect: vi.fn(() => ({
      x: 40,
      y: 50,
      left: 40,
      right: 90,
      top: 50,
      bottom: 100,
    })),
  }
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <Menu scope="actions" native={false} open>
            <Menu.Trigger scope="actions">
              <View />
            </Menu.Trigger>
            <Menu.Content scope="actions">
              <Menu.Sub scope="actions" open>
                <Menu.SubTrigger
                  scope="actions"
                  testID="more"
                  key="more"
                  onPointerLeave={leave}
                >
                  More
                </Menu.SubTrigger>
                <Menu.SubContent scope="actions" testID="panel">
                  <Menu.Item scope="actions" key="share">
                    Share
                  </Menu.Item>
                </Menu.SubContent>
              </Menu.Sub>
            </Menu.Content>
          </Menu>
        </ThestralUIProvider>,
        { createNodeMock: () => host }
      )
    })
    const trigger = tree.root
      .findAll((n) => n.props.testID === 'more' && n.props.onPointerLeave)
      .at(-1)!
    await act(async () => trigger.props.onPointerLeave({ pointerType: 'mouse' }))
    expect(leave).toHaveBeenCalledOnce()
    expect(host.getBoundingClientRect).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree?.unmount())
  }
})
