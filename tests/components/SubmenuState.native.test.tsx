import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { ContextMenu } from '@thestralui/ui/components/overlays/menu/context-menu'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from 'thestralui/native'
import { type ExpoMenuViewProps } from '../../packages/thestralui/src/setup/native/expoUIMenuAdapter'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const Host = vi.fn((_props: ExpoMenuViewProps) => null)
registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView: Host }))

test('native submenu communicates controlled and default opening to the adapter', async () => {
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
    expect(props.submenuPath).toEqual(['more'])
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('an explicitly opened submenu takes priority over earlier default and remembered rows', async () => {
  Host.mockClear()
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <ContextMenu native>
        <ContextMenu.Trigger>
          <View />
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.Sub key="initial" defaultOpen>
            <ContextMenu.SubTrigger key="initial-trigger">First</ContextMenu.SubTrigger>
            <ContextMenu.SubContent>
              <ContextMenu.Item key="one">One</ContextMenu.Item>
            </ContextMenu.SubContent>
          </ContextMenu.Sub>
          <ContextMenu.Group>
            <ContextMenu.Sub key="chosen" open={open}>
              <ContextMenu.SubTrigger key="chosen-trigger">Second</ContextMenu.SubTrigger>
              <ContextMenu.SubContent>
                <ContextMenu.Item key="two">Two</ContextMenu.Item>
              </ContextMenu.SubContent>
            </ContextMenu.Sub>
          </ContextMenu.Group>
        </ContextMenu.Content>
      </ContextMenu>
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  const props = () => Host.mock.lastCall![0]
  try {
    await act(async () => {
      tree = create(scene(false))
    })
    expect(props().submenuPath).toEqual(['initial'])
    await act(async () => tree.update(scene(true)))
    expect(props().submenuPath).toEqual(['chosen'])
    await act(async () => tree.update(scene(false)))
    await act(async () => props().onSubmenuChange!({ nativeEvent: { path: [] } }))
    await act(async () =>
      props().onSubmenuChange!({ nativeEvent: { path: ['initial'] } })
    )
    await act(async () => tree.update(scene(true)))
    expect(props().submenuPath).toEqual(['chosen'])
  } finally {
    await act(async () => tree?.unmount())
  }
})
