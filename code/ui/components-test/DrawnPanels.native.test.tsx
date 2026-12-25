import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { Dialog } from '@thestralui/dialog'
import { Popover } from '@thestralui/popover'
import { PortalProvider } from '@thestralui/portal'
import { getSafeArea } from '@thestralui/native'
import { createRef, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
const { focus, focused } = vi.hoisted(() => ({
  focus: vi.fn(),
  focused: {
    current: null as null | {
      id: string
      focus: () => void
      blur: () => void
      parentElement?: unknown
    },
  },
}))
vi.mock('react-native', async (load) => {
  const rn = await load<typeof import('react-native')>()
  return {
    ...rn,
    Platform: { ...rn.Platform, OS: 'ios' },
    AccessibilityInfo: { sendAccessibilityEvent: focus },
    TextInput: Object.assign(() => null, {
      State: { currentlyFocusedInput: () => focused.current },
    }),
  }
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
const safe = getSafeArea()
const initial = { ...safe.state }
async function mount(children: ReactNode) {
  const scene = (
    <ThestralUIProvider config={config}>
      <PortalProvider>{children}</PortalProvider>
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(scene)
    else
      tree = create(scene, {
        createNodeMock: (n) => ({
          id: (n.props as { testID?: string }).testID,
          focus: vi.fn(),
          measure: vi.fn(),
          measureInWindow: vi.fn(),
        }),
      })
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  focused.current = null
  focus.mockClear()
  safe.set(initial)
})
test('unanimated drawn dialogs report one completion for each committed transition', async () => {
  const complete = vi.fn()
  const panel = (open: boolean) => (
    <Dialog open={open} onAnimationComplete={complete}>
      <Dialog.Portal>
        <Dialog.Content>
          <View />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
  await mount(panel(false))
  await mount(panel(true))
  await mount(panel(true))
  await mount(panel(false))
  expect(complete.mock.calls).toEqual([[{ open: true }], [{ open: false }]])
})
