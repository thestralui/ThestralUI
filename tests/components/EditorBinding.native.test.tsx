import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Input } from '@thestralui/ui/components/forms/input/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = process.env.TEST_NATIVE_PLATFORM === 'android'

test('recycling a system editor retires its old listener and starts a fresh draft', async () => {
  const change = vi.fn()
  const scene = (id: string) => (
    <ThestralUIProvider config={config}>
      <Input native id={id} defaultValue={id} onChangeText={change} />
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(scene('a'))
  })
  try {
    const host = () =>
      tree.root.findByType(
        (android ? 'MaterialTextFieldView' : 'SystemInputView') as never
      )
    const { onInputChange, configuration } = host().props
    await act(async () => tree.update(scene('b')))
    await act(async () => {
      onInputChange({ nativeEvent: { value: 'old' } })
      if (!android)
        host().props.onInputChange({
          nativeEvent: { value: 'old', stepContext: configuration.stepContext },
        })
    })
    expect(change).not.toHaveBeenCalled()
    expect(host().props.configuration.value).toBe('b')
    await act(async () =>
      host().props.onInputChange({
        nativeEvent: {
          value: 'fresh',
          stepContext: host().props.configuration.stepContext,
        },
      })
    )
    expect(change).toHaveBeenCalledWith('fresh')
  } finally {
    await act(async () => tree.unmount())
  }
})
