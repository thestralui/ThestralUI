import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { PortalProvider } from 'thestralui/unstyled'
import { getSafeArea } from 'thestralui/native'
import { createRef, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
const keyboard = vi.hoisted(() => ({
  current: undefined as { screenY: number } | undefined,
}))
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
    useWindowDimensions: () => ({ width: 390, height: 840, scale: 2, fontScale: 1 }),
    Keyboard: { ...rn.Keyboard, metrics: () => keyboard.current },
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
  keyboard.current = undefined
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
function host(id: string) {
  return tree!.root.find((n) => typeof n.type === 'string' && n.props.testID === id)
}
test('a programmatic popover open marks its first mounted trigger as expanded', async () => {
  await mount(
    <Popover open>
      <Popover.Trigger testID="open">
        <View />
      </Popover.Trigger>
      <Popover.Trigger testID="other">
        <View />
      </Popover.Trigger>
    </Popover>
  )
  expect(host('open').props['aria-expanded']).toBe(true)
  expect(host('other').props['aria-expanded']).toBe(false)
})
test('retained dialog and popover panels both hide descendants from the reader when closed', async () => {
  const scene = (open: boolean) => (
    <>
      <Dialog keepChildrenMounted open={open}>
        <Dialog.Portal>
          <Dialog.Content testID="dialog">
            <View />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
      <Popover open={open} keepChildrenMounted>
        <Popover.Content testID="popover">
          <View />
        </Popover.Content>
      </Popover>
    </>
  )
  await mount(scene(true))
  await mount(scene(false))
  for (const id of ['dialog', 'popover']) {
    let node: ReturnType<typeof host> | null = host(id)
    while (node && !node.props.accessibilityElementsHidden && !node.props['aria-hidden'])
      node = node.parent
    expect(node).not.toBeNull()
  }
})
function press(id: string) {
  const target = tree!.root
    .findAll((n) => n.props.testID === id && n.props.onPress)
    .at(-1)
  expect(target).toBeDefined()
  return act(async () => target!.props.onPress({ preventDefault() {} }))
}
test('a hover-only trigger still opens on a touch device', async () => {
  const change = vi.fn()
  await mount(
    <Popover hoverable onOpenChange={change}>
      <Popover.Trigger testID="open" disablePressTrigger>
        <View />
      </Popover.Trigger>
    </Popover>
  )
  await press('open')
  expect(change).toHaveBeenCalledWith(true, 'press')
})
test('drawn native overlays dismiss once, unless cancellation is disabled', async () => {
  const close = vi.fn()
  const dialog = (cancelable: boolean) => (
    <Dialog open cancelable={cancelable} onOpenChange={close}>
      <Dialog.Portal>
        <Dialog.Overlay testID="overlay" />
        <Dialog.Content>
          <View />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
  await mount(dialog(true))
  await press('overlay')
  expect(close).toHaveBeenCalledExactlyOnceWith(false)
  await mount(dialog(false))
  expect(
    tree!.root.findAll((n) => n.props.testID === 'overlay' && n.props.onPress)
  ).toHaveLength(0)
})
test('hoverable mobile popovers keep their named dismissal backdrop', async () => {
  const change = vi.fn()
  await mount(
    <Popover open hoverable onOpenChange={change}>
      <Popover.Content>
        <View />
      </Popover.Content>
    </Popover>
  )
  const dismiss = tree!.root
    .findAll((n) => n.props['aria-label'] && n.props.onPress)
    .at(-1)
  expect(dismiss).toBeDefined()
  await act(async () => dismiss!.props.onPress({ preventDefault() {} }))
  expect(change).toHaveBeenCalledWith(false, 'press')
})
test('a nonmodal dialog escapes a clipping parent and lets unrelated touches through', async () => {
  await mount(
    <View testID="box" overflow="hidden">
      <Dialog open modal={false}>
        <Dialog.Portal>
          <Dialog.Content testID="panel">
            <View />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </View>
  )
  expect(host('box').findAll((n) => n.props.testID === 'panel')).toHaveLength(0)
  expect(host('panel')).toBeDefined()
})
function style(node: { props: { style?: unknown } }) {
  return Object.assign({}, ...[node.props.style].flat(Infinity))
}
test('the native dialog viewport keeps the card inside all four system edges', async () => {
  safe.set({
    enabled: true,
    initialMetrics: {
      insets: { top: 49, bottom: 34, left: 11, right: 12 },
      frame: { x: 0, y: 0, width: 390, height: 840 },
    },
  })
  await mount(
    <Dialog open>
      <Dialog.Portal testID="surface">
        <Dialog.Content>
          <View />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
  expect(style(host('surface'))).toMatchObject({
    paddingTop: 49,
    paddingBottom: 34,
    paddingLeft: 11,
    paddingRight: 12,
  })
})
test('a slotted popover attaches the panel ref and props to the supplied view', async () => {
  const ref = createRef<React.ComponentRef<typeof View>>()
  await mount(
    <Popover open>
      <Popover.Content asChild ref={ref} aria-label="Panel">
        <View testID="slot" />
      </Popover.Content>
    </Popover>
  )
  expect(ref.current).toMatchObject({ id: 'slot' })
  expect(host('slot').props.accessibilityLabel ?? host('slot').props['aria-label']).toBe(
    'Panel'
  )
})
test('opening a dialog from code restores the previously focused editor', async () => {
  const previous = { id: 'prior', focus: vi.fn(), blur: vi.fn() }
  focused.current = previous
  const scene = (open: boolean) => (
    <Dialog open={open}>
      <Dialog.Trigger testID="unrelated" />
      <Dialog.Portal>
        <Dialog.Content>
          <View />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
  await mount(scene(false))
  await mount(scene(true))
  focused.current = null
  await mount(scene(false))
  expect(focus).toHaveBeenLastCalledWith(previous, 'focus')
  expect(previous.focus).toHaveBeenCalledOnce()
})

test('a trigger press takes precedence over an unrelated focused editor', async () => {
  const previous = { id: 'prior', focus: vi.fn(), blur: vi.fn() }
  focused.current = previous
  await mount(
    <Dialog>
      <Dialog.Trigger testID="opener" />
      <Dialog.Portal>
        <Dialog.Content>
          <Dialog.Close testID="close" />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
  await press('opener')
  focused.current = null
  await press('close')
  expect(focus).toHaveBeenLastCalledWith(
    expect.objectContaining({ id: 'opener' }),
    'focus'
  )
  expect(previous.focus).not.toHaveBeenCalled()
})

test('a refused trigger request does not claim a later programmatic open', async () => {
  const previous = { id: 'prior', focus: vi.fn(), blur: vi.fn() }
  const scene = (open: boolean) => (
    <Dialog open={open}>
      <Dialog.Trigger testID="opener" />
      <Dialog.Portal>
        <Dialog.Content>
          <View />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
  await mount(scene(false))
  await press('opener')
  focused.current = previous
  await mount(scene(true))
  focused.current = null
  await mount(scene(false))
  expect(focus).toHaveBeenLastCalledWith(previous, 'focus')
  expect(previous.focus).toHaveBeenCalledOnce()
})

test('a drawn dialog limits its scrolling viewport to the space above the keyboard', async () => {
  keyboard.current = { screenY: 520 }
  await mount(
    <Dialog open>
      <Dialog.Portal testID="window">
        <Dialog.Content>
          <View />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
  expect(style(host('window')).paddingBottom).toBe(320)
})
test.each(['dialog', 'popover'])(
  'a retained %s releases only editors belonging to its panel on close',
  async (kind) => {
    const ref = createRef<React.ComponentRef<typeof View>>()
    const scene = (open: boolean) =>
      kind === 'dialog' ? (
        <Dialog open={open} keepChildrenMounted>
          <Dialog.Portal>
            <Dialog.Content ref={ref} testID="card">
              <View />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      ) : (
        <Popover open={open} keepChildrenMounted>
          <Popover.Content ref={ref} testID="card">
            <View />
          </Popover.Content>
        </Popover>
      )
    await mount(scene(true))
    expect(ref.current).toBeTruthy()
    const blur = vi.fn()
    focused.current = { id: 'editor', focus: vi.fn(), blur, parentElement: ref.current }
    await mount(scene(false))
    expect(blur).toHaveBeenCalledOnce()
    focused.current = null
    await mount(scene(true))
    const outside = vi.fn()
    focused.current = { id: 'external', focus: vi.fn(), blur: outside, parentElement: {} }
    await mount(scene(false))
    expect(outside).not.toHaveBeenCalled()
  }
)
