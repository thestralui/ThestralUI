import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { PortalProvider } from 'thestralui/unstyled'
import { type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})
async function rows(items: ReactNode) {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <PortalProvider>
          <Menu native={false} open>
            <Menu.Trigger>
              <View />
            </Menu.Trigger>
            <Menu.Content>{items}</Menu.Content>
          </Menu>
        </PortalProvider>
      </ThestralUIProvider>,
      { createNodeMock: () => ({ measure() {}, measureInWindow() {} }) }
    )
  })
}
function host(id: string) {
  return tree!.root.find((n) => typeof n.type === 'string' && n.props.testID === id)
}
function style(id: string) {
  return Object.assign({}, ...[host(id).props.style].flat(Infinity))
}
test('destructive menu commands have a separate foreground cue', async () => {
  await rows(
    <>
      <Menu.Item key="keep">
        <Menu.ItemTitle testID="keep">Keep</Menu.ItemTitle>
      </Menu.Item>
      <Menu.Item key="del" destructive>
        <Menu.ItemTitle testID="del">Delete</Menu.ItemTitle>
      </Menu.Item>
    </>
  )
  expect(style('del').color).toBeTruthy()
  expect(style('del').color).not.toEqual(style('keep').color)
})
