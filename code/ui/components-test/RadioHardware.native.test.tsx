import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { RadioGroup } from '@thestralui/radio-group'
import { render } from '@testing-library/react-native'
import { test, expect, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = process.env.TEST_NATIVE_PLATFORM === 'android'

test('a hardware press from the focused item reaches its key handler once with modifiers', () => {
  const onKeyDown = vi.fn()
  const other = vi.fn()
  const page = render(
    <ThestralUIProvider config={config}>
      <RadioGroup native>
        <RadioGroup.Item value="one" onKeyDown={onKeyDown} />
        <RadioGroup.Item value="two" onKeyDown={other} />
      </RadioGroup>
    </ThestralUIProvider>
  )
  const [first] = page.UNSAFE_root.findAllByType(
    (android ? 'MaterialInputView' : 'SystemInputView') as never
  )
  const event = {
    nativeEvent: {
      key: 'ArrowRight',
      shiftKey: true,
      ctrlKey: true,
      metaKey: false,
      altKey: false,
    },
  }
  first.props.onInputKeyDown(event)
  expect(onKeyDown).toHaveBeenCalledExactlyOnceWith(event)
  expect(other).not.toHaveBeenCalled()
  expect(first.props.configuration).not.toHaveProperty('onKeyDown')
})
