import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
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

test.each([false, true])(
  'fallback keys bubble from item to group unless stopped (%s)',
  (stop) => {
    const calls: string[] = []
    const page = render(
      <ThestralUIProvider config={config}>
        <RadioGroup native onKeyDown={() => calls.push('group')}>
          <RadioGroup.Item
            value="one"
            onKeyDown={(event) => {
              calls.push('item')
              if (stop) event.stopPropagation()
            }}
          />
        </RadioGroup>
      </ThestralUIProvider>
    )
    const host = page.UNSAFE_root.findByType(
      (android ? 'MaterialInputView' : 'SystemInputView') as never
    )
    let stopped = false
    const event = {
      nativeEvent: { key: 'Enter' },
      stopPropagation: () => {
        stopped = true
      },
      isPropagationStopped: () => stopped,
    }
    host.props.onInputKeyDown(event)
    expect(calls).toEqual(stop ? ['item'] : ['item', 'group'])
    if (android) {
      // RN bubbles its own event to the group when root key dispatch is enabled.
      // The tagged item's normal key handler must never bubble a second time.
      calls.length = 0
      host.props.onKeyDown(event)
      expect(calls).toEqual(['item'])
    }
  }
)

test('contiguous choices forward keys to the group without changing native indicators', () => {
  const onKeyDown = vi.fn()
  const page = render(
    <ThestralUIProvider config={config}>
      <RadioGroup native gap={0} onKeyDown={onKeyDown}>
        <RadioGroup.Item value="one" />
        <RadioGroup.Item value="two" />
      </RadioGroup>
    </ThestralUIProvider>
  )
  const hosts = page.UNSAFE_root.findAllByType(
    (android ? 'MaterialInputView' : 'SystemInputView') as never
  )
  expect(hosts).toHaveLength(android ? 2 : 1)
  const [host] = hosts
  if (!android)
    expect(host.props.configuration).toMatchObject({
      inlineIndicator: 'checkmark',
      radioKeyEvents: true,
    })
  const event = { nativeEvent: { key: 'ArrowDown' } }
  host.props.onInputKeyDown(event)
  expect(onKeyDown).toHaveBeenCalledExactlyOnceWith(event)
})
