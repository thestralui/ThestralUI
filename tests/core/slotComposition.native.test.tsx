import { mergeSlotStyleProps } from '@thestralui/ui/styling/mergeSlotStyleProps'
import { composeRefs } from 'thestralui/hooks'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  Slot,
  styled,
  Slottable,
  ThestralUIProvider,
  View,
} from 'thestralui/styling'
import { createRef, type ReactNode } from 'react'
import { Pressable, Text, View as Host } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { ResponsiveGrid } from '@thestralui/ui/components/layout/stack/index'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
async function render(children: ReactNode) {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="light">
        {children}
      </ThestralUIProvider>
    )
  })
  return tree!.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'target'
  )
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})

test('a disabled owner never forwards press actions through a slot', async () => {
  const run = vi.fn()
  const target = await render(
    <View disabled asChild onPress={run} onLongPress={run}>
      <Pressable testID="target" />
    </View>
  )
  target.props.onPress?.({})
  target.props.onLongPress?.({})
  expect(run).not.toHaveBeenCalled()
})

test('React detaches callback cleanups, ordinary callbacks and object refs together', async () => {
  const cleanup = vi.fn()
  const attached = vi.fn(() => cleanup)
  const ordinary = vi.fn()
  const current = createRef<object>()
  const ref = composeRefs<object | null>(attached, ordinary, current)
  await act(async () => {
    tree = create(<Host ref={ref} />, { createNodeMock: () => ({}) })
  })
  expect(current.current).not.toBeNull()
  await act(async () => tree!.unmount())
  expect(cleanup).toHaveBeenCalledTimes(1)
  expect(attached).toHaveBeenCalledTimes(1)
  expect(ordinary).toHaveBeenLastCalledWith(null)
  expect(current.current).toBeNull()
})

test('native style arrays retain child precedence and opaque registrations', async () => {
  const child = [{ height: 23 }, [{ width: 7 }]]
  const target = await render(
    <Slot style={{ width: 8 }}>
      <Host testID="target" style={child} />
    </Slot>
  )
  expect([target.props.style].flat(Infinity)).toEqual([
    { width: 8 },
    { height: 23 },
    { width: 7 },
  ])
  expect(mergeSlotStyleProps({ style: 51 }, { style: 57 }).style).toEqual([51, 57])
})

test('Slottable delegates to the marked child and keeps siblings in place', async () => {
  const target = await render(
    <Slot testID="target">
      <Text>before</Text>
      <Slottable>
        <Host>
          <Text>label</Text>
        </Host>
      </Slottable>
      <Text>after</Text>
    </Slot>
  )
  expect(target.findAllByType(Text).map((t) => t.props.children)).toEqual([
    'before',
    'label',
    'after',
  ])
})

test('child cancellation vetoes the owner action', async () => {
  const order: string[] = []
  const target = await render(
    <Slot onPress={() => order.push('parent')}>
      <Pressable
        testID="target"
        onPress={(e) => {
          order.push('child')
          e.preventDefault()
        }}
      />
    </Slot>
  )
  target.props.onPress({
    preventDefault() {
      this.defaultPrevented = true
    },
  })
  expect(order).toEqual(['child'])
})

test('a grid slots the caller host itself, without an intervening cell', async () => {
  const target = await render(
    <ResponsiveGrid asChild testID="target">
      <Host accessibilityLabel="grid" />
    </ResponsiveGrid>
  )
  expect(target.props.accessibilityLabel).toBe('grid')
})

test('a child cannot re-enable a disabled slotted owner or run its own activation handlers', async () => {
  const run = vi.fn()
  const target = await render(
    <View disabled asChild onPress={run}>
      <Pressable
        testID="target"
        disabled={false}
        onPress={run}
        onLongPress={run}
        accessibilityState={{ disabled: false, selected: true }}
      />
    </View>
  )
  target.props.onPress?.({})
  target.props.onLongPress?.({})
  expect(run).not.toHaveBeenCalled()
  expect(target.props.disabled).toBe(true)
  expect(target.props.accessibilityState).toMatchObject({
    disabled: true,
    selected: true,
  })
})

test('a native render callback can forward a press handler without duplicating it', async () => {
  const Action = styled(Pressable, { displayName: 'Action' })
  const press = vi.fn()
  const target = await render(
    <Action
      testID="target"
      onPress={press}
      render={(props) => <Pressable {...props} />}
    />
  )
  target.props.onPress({})
  expect(press).toHaveBeenCalledOnce()
})
