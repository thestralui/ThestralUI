import { AlertDialog as AlertUI } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View, Text } from 'thestralui/styling'
import { PortalProvider } from 'thestralui/unstyled'
import { Alert } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { createRef, type ReactNode } from 'react'
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  AccessibilityInfo: { sendAccessibilityEvent: vi.fn() },
  Alert: { alert: vi.fn() },
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer
const calls = () => vi.mocked(Alert.alert).mock.calls
async function mount(parts: ReactNode, options: Record<string, unknown> = {}) {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <PortalProvider>
          <AlertUI native defaultOpen {...options}>
            {parts}
          </AlertUI>
        </PortalProvider>
      </ThestralUIProvider>,
      {
        createNodeMock: (n) => ({
          id: (n.props as { testID?: string }).testID,
          focus: vi.fn(),
        }),
      }
    )
  })
}
function host(id: string) {
  return tree.root.find((n) => typeof n.type === 'string' && n.props.testID === id)
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  vi.clearAllMocks()
})
test('a native slotted opener receives its ref without dropping the actual view', async () => {
  const ref = createRef<React.ComponentRef<typeof View>>()
  await mount(
    <>
      <AlertUI.Trigger ref={ref} asChild>
        <View testID="caller" />
      </AlertUI.Trigger>
      <AlertUI.Title>Delete?</AlertUI.Title>
    </>,
    { defaultOpen: false }
  )
  expect(ref.current).toMatchObject({ id: 'caller' })
})
test('slotted icon actions use the inner accessible label', async () => {
  await mount(
    <>
      <AlertUI.Title>Delete?</AlertUI.Title>
      <AlertUI.Action asChild>
        <View aria-label="Confirm deletion" />
      </AlertUI.Action>
    </>
  )
  expect(calls()[0][2]![0].text).toBe('Confirm deletion')
})
test('drawn alert controls expose button roles without custom children', async () => {
  await mount(
    <>
      <AlertUI.Trigger testID="open">
        <Text>Open</Text>
      </AlertUI.Trigger>
      <AlertUI.Portal>
        <AlertUI.Content>
          <AlertUI.Title>Delete?</AlertUI.Title>
          <AlertUI.Action testID="save">
            <Text>Save</Text>
          </AlertUI.Action>
          <AlertUI.Destructive testID="remove">
            <Text>Delete</Text>
          </AlertUI.Destructive>
          <AlertUI.Cancel testID="cancel">
            <Text>Cancel</Text>
          </AlertUI.Cancel>
        </AlertUI.Content>
      </AlertUI.Portal>
    </>,
    { native: false }
  )
  for (const id of ['open', 'save', 'remove', 'cancel'])
    expect(host(id).props.role ?? host(id).props.accessibilityRole).toBe('button')
})
test('the native alert retains opener layout siblings and removes presentation-only content', async () => {
  await mount(
    <>
      <View testID="layout">
        <Text testID="caption">Caption</Text>
        <AlertUI.Trigger testID="open">
          <Text>Open</Text>
        </AlertUI.Trigger>
      </View>
      <AlertUI.Title>Delete?</AlertUI.Title>
    </>
  )
  expect(host('layout').findByProps({ testID: 'caption' })).toBeDefined()
  expect(host('open')).toBeDefined()
})
test('description paragraphs are separated while inline pieces remain together', async () => {
  await mount(
    <>
      <AlertUI.Title>Check</AlertUI.Title>
      <AlertUI.Description>
        <Text>Line {1}</Text>
        <Text>Line {2}</Text>
      </AlertUI.Description>
    </>
  )
  expect(calls()[0][1]).toBe('Line 1\nLine 2')
})
test('a nested alert keeps its title and actions out of the outer presentation', async () => {
  await mount(
    <AlertUI.Content>
      <AlertUI.Title>Outer</AlertUI.Title>
      <AlertUI.Action testID="confirm">Confirm</AlertUI.Action>
      <AlertUI native>
        <AlertUI.Title>Inner</AlertUI.Title>
        <AlertUI.Action testID="discard">Discard</AlertUI.Action>
      </AlertUI>
    </AlertUI.Content>
  )
  expect(Alert.alert).not.toHaveBeenCalled()
  expect(host('confirm')).toBeDefined()
  expect(tree.root.findAllByProps({ testID: 'discard' })).toHaveLength(0)
})

test('a throwing action cannot strand an already dismissed alert in open state', async () => {
  const onOpenChange = vi.fn()
  await mount(
    <>
      <AlertUI.Title>Check</AlertUI.Title>
      <AlertUI.Action
        onPress={(event) => {
          event.preventDefault()
          throw Error('app failure')
        }}
      >
        Confirm
      </AlertUI.Action>
    </>,
    { onOpenChange }
  )
  await act(async () => {
    expect(() => calls()[0][2]![0].onPress!()).toThrow('app failure')
  })
  expect(onOpenChange).toHaveBeenCalledWith(false)
})

test('the native alert opener exposes its button role and expanded state', async () => {
  await mount(
    <>
      <AlertUI.Trigger testID="opener">
        <Text>Open</Text>
      </AlertUI.Trigger>
      <AlertUI.Title>Continue?</AlertUI.Title>
    </>
  )
  const { role, accessibilityRole, accessibilityState } = host('opener').props
  expect(role ?? accessibilityRole).toBe('button')
  expect(accessibilityState?.expanded).toBe(true)
})

test('the dismissable layer and its child share the live host and native inspection is empty', async () => {
  const { Dismissable, debugDismissableLayers } = await import('thestralui/unstyled')
  const layer = vi.fn()
  const child = vi.fn()
  await mount(
    <Dismissable ref={layer}>
      <View testID="layer" ref={child} />
    </Dismissable>,
    { native: false, defaultOpen: false }
  )
  expect(child).toHaveBeenCalledWith(expect.objectContaining({ id: 'layer' }))
  expect(layer).toHaveBeenCalledWith(child.mock.calls[0][0])
  expect(debugDismissableLayers()).toEqual([])
})

test('drawn alert controls host literal labels in native text', async () => {
  await mount(
    <>
      <AlertUI.Trigger testID="open">Open</AlertUI.Trigger>
      <AlertUI.Portal>
        <AlertUI.Content>
          <AlertUI.Title>Continue?</AlertUI.Title>
          <AlertUI.Action testID="act">Save {2}</AlertUI.Action>
          <AlertUI.Cancel testID="cancel">Cancel</AlertUI.Cancel>
          <AlertUI.Destructive testID="remove">Delete</AlertUI.Destructive>
        </AlertUI.Content>
      </AlertUI.Portal>
    </>,
    { native: false }
  )
  for (const id of ['open', 'act', 'cancel', 'remove']) {
    expect(host(id).children.some((child) => typeof child === 'string')).toBe(false)
    expect(host(id).children.length).toBeGreaterThan(0)
  }
})
