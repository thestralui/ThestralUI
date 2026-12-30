import { RovingFocusGroup, RovingFocusGroupItem } from 'thestralui/unstyled'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import {
  createFocusScopeControllerScope,
  useFocusScope,
  FocusScopeController,
  useFocusScopeControllerContext,
} from 'thestralui/unstyled'
import { focusFocusable } from 'thestralui/unstyled'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { createRef, type ReactNode } from 'react'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
async function mount(children: ReactNode) {
  const scene = <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
  await act(async () => {
    if (tree) tree.update(scene)
    else
      tree = create(scene, {
        createNodeMock: (n) => ({
          id: (n.props as { testID?: string }).testID,
          focus: vi.fn(),
        }),
      })
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})
// CASE focus-owner
test('an outer explicit focus scope remains readable inside another controller', async () => {
  const useOuter = createFocusScopeControllerScope()
  function Read() {
    const scope = useOuter(undefined)
    const enabled = useFocusScopeControllerContext(
      'Read',
      scope.__scopeFocusScope
    ).enabled
    return <View testID="scope" accessibilityState={{ selected: enabled }} />
  }
  function Test() {
    const scope = useOuter(undefined)
    return (
      <FocusScopeController {...scope} enabled>
        <FocusScopeController enabled={false}>
          <Read />
        </FocusScopeController>
      </FocusScopeController>
    )
  }
  await mount(<Test />)
  expect(
    tree!.root.findByProps({ testID: 'scope' }).props.accessibilityState.selected
  ).toBe(true)
})
test('the public focus scope hook forwards a host ref on native', async () => {
  const ref = createRef<React.ComponentRef<typeof View>>()
  function Example() {
    const attrs = useFocusScope({ enabled: true }, ref as never)
    return <View {...(attrs as React.ComponentProps<typeof View>)} testID="panel" />
  }
  await mount(<Example />)
  expect(ref.current).toMatchObject({ id: 'panel' })
})
test('drawn select label activation follows the enabled state of the mounted trigger', async () => {
  const change = vi.fn()
  const select = (disabled: boolean) => (
    <Select id="city" onOpenChange={change}>
      <Select.Trigger disabled={disabled} />
      <Select.Item value="a">A</Select.Item>
    </Select>
  )
  await mount(select(true))
  await act(async () => focusFocusable('city'))
  expect(change).not.toHaveBeenCalled()
  await mount(select(false))
  await act(async () => focusFocusable('city'))
  expect(change).toHaveBeenCalledWith(true, expect.anything())
})
test('native select captions never request the hidden drawn menu', async () => {
  const change = vi.fn()
  await mount(
    <Select native id="city" onOpenChange={change}>
      <Select.Trigger />
      <Select.Item value="a">A</Select.Item>
    </Select>
  )
  await act(async () => focusFocusable('city'))
  expect(change).not.toHaveBeenCalled()
})
test('the named roving choice export is the compound item on mobile', () => {
  expect(typeof RovingFocusGroupItem).not.toBe('undefined')
  expect(RovingFocusGroupItem).toBe(RovingFocusGroup.Item)
})
