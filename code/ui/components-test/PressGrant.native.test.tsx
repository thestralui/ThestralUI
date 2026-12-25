import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, View, createThestralUI } from '@thestralui/core'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('disabling an iOS target retires the pending grant before it can be re-enabled', async () => {
  const press = vi.fn()
  const target = (disabled: boolean) => (
    <ThestralUIProvider config={config}>
      <View disabled={disabled} onPress={press} />
    </ThestralUIProvider>
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(target(false))
  })
  const host = () =>
    tree.root.find((node) => typeof node.props.onResponderGrant === 'function')
  const release = () => {
    const up = pressEvent()
    up.nativeEvent.touches = []
    host().props.onResponderRelease(up)
  }
  try {
    await act(async () => host().props.onResponderGrant(pressEvent()))
    await act(async () => tree.update(target(true)))
    await act(async () => tree.update(target(false)))
    await act(async () => release())
    expect(press).not.toHaveBeenCalled()
    await act(async () => {
      host().props.onResponderGrant(pressEvent())
      release()
    })
    expect(press).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree.unmount())
  }
})
