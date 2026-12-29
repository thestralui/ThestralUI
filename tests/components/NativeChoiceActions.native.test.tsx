import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import { ListItem } from 'thestralui'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

vi.hoisted(() => {
  vi.stubEnv('TEST_NATIVE_PLATFORM', process.env.TEST_NATIVE_PLATFORM ?? 'ios')
})

const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer

async function mount(node: React.ReactNode) {
  await act(async () => {
    tree = create(<ThestralUIProvider config={config}>{node}</ThestralUIProvider>)
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
})
function host(id: string) {
  return tree.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === id
  )
}

test('a read-only native checkbox row exposes its value and unavailable action', async () => {
  await mount(
    <>
      <ListItem native={false} checked testID="readonly">
        Enabled
      </ListItem>
      <ListItem native={false} checked={false} testID="action" onPress={() => {}}>
        Edit
      </ListItem>
    </>
  )
  const readonly = host('readonly').find(
    (node) =>
      typeof node.type === 'string' &&
      node.props.role === 'checkbox' &&
      node.props.accessible
  )
  expect(readonly.props.accessibilityState).toMatchObject({
    checked: true,
    disabled: true,
  })
  expect(host('action').props.accessibilityState.disabled).not.toBe(true)
})

test('a checked row and its accessory are separate accessibility targets', async () => {
  const row = vi.fn()
  const accessory = vi.fn()
  await mount(
    <ListItem
      native={false}
      checked
      testID="row"
      onPress={row}
      iconAfter={
        <View
          testID="action"
          accessibilityLabel="Details"
          role="button"
          accessible
          onPress={accessory}
        />
      }
    >
      Alerts
    </ListItem>
  )
  const action = host('action')
  expect(action.props.accessible).toBe(true)
  expect(action.props.role).toBe('button')
  expect(host('row').props.accessible).toBe(false)
  const checkbox = host('row').find(
    (node) =>
      typeof node.type === 'string' &&
      node.props.role === 'checkbox' &&
      node.props.accessible
  )
  expect(checkbox.props.accessibilityState.checked).toBe(true)
  await act(async () => {
    checkbox.props.onResponderGrant(pressEvent())
    checkbox.props.onResponderRelease(pressEvent())
  })
  expect(row).toHaveBeenCalledOnce()
  expect(accessory).not.toHaveBeenCalled()
})
