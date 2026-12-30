import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { PortalProvider } from 'thestralui/unstyled'
import { type ReactNode, useState } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

vi.hoisted(() => {
  vi.stubEnv('TEST_NATIVE_PLATFORM', process.env.TEST_NATIVE_PLATFORM ?? 'ios')
})

const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer

async function mount(node: ReactNode) {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <PortalProvider shouldAddRootHost>{node}</PortalProvider>
      </ThestralUIProvider>,
      {
        createNodeMock: () => ({
          measure() {},
          measureInWindow() {},
          focus() {},
        }),
      }
    )
  })
}

afterEach(async () => {
  await act(async () => tree?.unmount())
})

async function press(id: string) {
  const node = tree.root.findAll((n) => n.props.testID === id && n.props.onPress).at(-1)!
  await act(async () => node.props.onPress({ preventDefault() {} }))
}

test.each([false, true])(
  'a drawn trigger waits for the controlled peer to close (accepts close = %s)',
  async (accept) => {
    const calls: string[] = []
    const first = vi.fn()
    function Pair() {
      const [open, setOpen] = useState(false)
      return (
        <Menu.TriggerGroup>
          <Menu
            native={false}
            open={open}
            onOpenChange={(next) => {
              first(next)
              if (next || accept) setOpen(next)
            }}
          >
            <Menu.Trigger testID="a" />
            <Menu.Content />
          </Menu>
          <Menu
            native={false}
            open={false}
            onOpenChange={(next) => calls.push((open ? 'overlap' : 'closed') + next)}
          >
            <Menu.Trigger testID="b" />
            <Menu.Content />
          </Menu>
        </Menu.TriggerGroup>
      )
    }
    await mount(<Pair />)
    await press('a')
    await press('b')
    expect(first.mock.calls).toEqual([[true], [false]])
    expect(calls).toEqual(accept ? ['closedtrue'] : [])
  }
)

test('an independent menu inside a drawn panel does not close the enclosing menubar', async () => {
  const outer = vi.fn()
  const inner = vi.fn()
  await mount(
    <Menu.TriggerGroup>
      <Menu native={false} onOpenChange={outer}>
        <Menu.Trigger testID="a" />
        <Menu.Content>
          <Menu native={false} onOpenChange={inner}>
            <Menu.Trigger testID="b" />
            <Menu.Content />
          </Menu>
        </Menu.Content>
      </Menu>
    </Menu.TriggerGroup>
  )
  await press('a')
  await press('b')
  expect(inner).toHaveBeenCalledExactlyOnceWith(true)
  expect(outer).toHaveBeenCalledExactlyOnceWith(true)
})

test.each([true, false, undefined])(
  'a grouped drawn menu respects modal=%s at its portal',
  async (modal) => {
    await mount(
      <Menu.TriggerGroup>
        <Menu native={false} modal={modal}>
          <Menu.Trigger testID="activate" />
          <Menu.Portal>
            <Menu.Content />
          </Menu.Portal>
        </Menu>
      </Menu.TriggerGroup>
    )
    await press('activate')
    const portal = tree.root.findAll(
      (node) =>
        node.props.onRequestClose &&
        typeof node.props.accessibilityViewIsModal === 'boolean'
    )
    expect(portal.length).toBeGreaterThan(0)
    expect(portal[0].props.accessibilityViewIsModal).toBe(modal ?? false)
  }
)
