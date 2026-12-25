import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { Menu } from '@thestralui/menu'
import { PortalProvider } from '@thestralui/portal'
import { type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
async function mount(node: ReactNode) {
  const scene = (
    <ThestralUIProvider config={config} defaultTheme="dark">
      <PortalProvider shouldAddRootHost>{node}</PortalProvider>
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(scene)
    else
      tree = create(scene, {
        createNodeMock: ({ props }) => ({
          testID: (props as { testID?: string }).testID,
          measure() {},
          measureInWindow() {},
          focus() {},
        }),
      })
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})
function hosts(id: string) {
  return tree!.root.findAll((n) => typeof n.type === 'string' && n.props.testID === id)
}
function host(id: string) {
  return hosts(id)[0]
}
function style(id: string) {
  return Object.assign({}, ...[host(id).props.style].flat(Infinity))
}
async function press(id: string) {
  const node = tree!.root.findAll((n) => n.props.testID === id && n.props.onPress).at(-1)!
  await act(async () => node.props.onPress({ preventDefault() {} }))
}

test('a rejected controlled close retains the active opener', async () => {
  const change = vi.fn()
  const panel = (open: boolean) => (
    <Menu native={false} open={open} onOpenChange={change}>
      <Menu.Trigger testID="toggle" />
      <Menu.Content testID="panel" />
    </Menu>
  )
  await mount(panel(false))
  await press('toggle')
  await mount(panel(true))
  await press('toggle')
  expect(change.mock.calls.at(-1)).toEqual([false])
  expect(host('toggle').props['aria-expanded']).toBe(true)
})
test('retained content relinquishes touches and accessibility on controlled close', async () => {
  const panel = (open: boolean) => (
    <Menu native={false} open={open}>
      <Menu.Content testID="panel" forceMount>
        <Menu.Item key="one">One</Menu.Item>
      </Menu.Content>
    </Menu>
  )
  await mount(panel(true))
  await mount(panel(false))
  expect(host('panel').props.pointerEvents ?? style('panel').pointerEvents).toBe('none')
  expect(host('panel').props['aria-hidden']).toBe(true)
})
test('a parent transition never requests a close from a closed submenu', async () => {
  const onOpenChange = vi.fn()
  const panel = (open: boolean) => (
    <Menu native={false} open={open}>
      <Menu.Content forceMount>
        <Menu.Sub open={false} onOpenChange={onOpenChange}>
          <Menu.SubTrigger key="more">More</Menu.SubTrigger>
        </Menu.Sub>
      </Menu.Content>
    </Menu>
  )
  await mount(panel(true))
  await mount(panel(false))
  await mount(panel(true))
  expect(onOpenChange).not.toHaveBeenCalled()
})

function rows(node: ReactNode) {
  return mount(
    <Menu native={false} open>
      <Menu.Content>{node}</Menu.Content>
    </Menu>
  )
}

test('inline content and subcontent mount on demand or when explicitly retained', async () => {
  const panel = (forceMount: boolean) => (
    <Menu native={false} open={false}>
      <Menu.Content testID="panel" forceMount={forceMount}>
        <Menu.Sub open={false}>
          <Menu.SubContent testID="sub" forceMount={forceMount} />
        </Menu.Sub>
      </Menu.Content>
    </Menu>
  )
  await mount(panel(false))
  expect(hosts('panel')).toHaveLength(0)
  await mount(panel(true))
  expect(hosts('panel')).toHaveLength(1)
  expect(hosts('sub')).toHaveLength(1)
  await rows(
    <Menu.Sub open={false}>
      <Menu.SubContent testID="sub" />
    </Menu.Sub>
  )
  expect(hosts('sub')).toHaveLength(0)
})
