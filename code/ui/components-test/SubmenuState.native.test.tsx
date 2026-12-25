import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { ContextMenu } from '@thestralui/context-menu'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from '@thestralui/native'
import { type ExpoMenuViewProps } from '../../core/native/src/expoUIMenuAdapter'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('native submenu communicates controlled and default opening to the adapter', async () => {
  const Host = vi.fn((_props: ExpoMenuViewProps) => null)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView: Host }))
  const change = vi.fn()
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <ContextMenu native>
            <ContextMenu.Trigger>
              <View />
            </ContextMenu.Trigger>
            <ContextMenu.Portal>
              <ContextMenu.Content>
                <ContextMenu.Sub open defaultOpen onOpenChange={change}>
                  <ContextMenu.SubTrigger key="more">More</ContextMenu.SubTrigger>
                  <ContextMenu.SubContent>
                    <ContextMenu.Item key="save">Save</ContextMenu.Item>
                  </ContextMenu.SubContent>
                </ContextMenu.Sub>
              </ContextMenu.Content>
            </ContextMenu.Portal>
          </ContextMenu>
        </ThestralUIProvider>
      )
    })
    const props = Host.mock.lastCall![0]
    expect(props.actions[0].subactions).toHaveLength(1)
    expect(props.actions[0]).toMatchObject({ open: true, defaultOpen: true })
  } finally {
    await act(async () => tree?.unmount())
  }
})
