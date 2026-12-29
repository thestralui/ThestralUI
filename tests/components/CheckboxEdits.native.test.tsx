import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { Checkbox } from '@thestralui/ui/components/forms/checkbox/index'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { act, render } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test.each([true, false])(
  'two iPhone checkbox actions survive an intervening render (%s)',
  (commit) => {
    const changed = vi.fn()
    const pressed = vi.fn()
    const page = render(
      <ThestralUIProvider config={config}>
        <Checkbox native onPress={pressed} onCheckedChange={changed} />
      </ThestralUIProvider>
    )
    const host = page.UNSAFE_root.findByType('SystemInputView' as never)
    const { stepContext, checkboxID } = host.props.configuration
    const dispatch = host.props.onInputChange
    const tap = (count: number) =>
      dispatch({
        nativeEvent: {
          stepContext,
          checkboxID,
          checkboxEventCount: count,
          previousValue: count === 1 ? 'false' : 'true',
          value: count === 1,
        },
      })
    if (commit) {
      act(() => {
        tap(1)
      })
      expect(host.props.configuration.checkboxEventCount).toBe(1)
      act(() => {
        tap(2)
      })
    } else {
      act(() => {
        tap(1)
        tap(2)
      })
    }
    act(() => {
      tap(2)
    })
    expect(changed.mock.calls).toEqual([[true], [false]])
    expect(pressed).toHaveBeenCalledTimes(2)
    expect(host.props.configuration).toMatchObject({
      value: 'false',
      checkboxEventCount: 2,
    })
  }
)

test('a cancelled iPhone action is acknowledged and cannot toggle a replacement checkbox', () => {
  const changed = vi.fn()
  const scene = (id: string) => (
    <ThestralUIProvider config={config}>
      <Checkbox
        native
        testID={id}
        onPress={(event) => event.preventDefault()}
        onCheckedChange={changed}
      />
    </ThestralUIProvider>
  )
  const page = render(scene('first'))
  const host = page.UNSAFE_root.findByType('SystemInputView' as never)
  const { stepContext, checkboxID } = host.props.configuration
  const event = {
    nativeEvent: {
      stepContext,
      checkboxID,
      checkboxEventCount: 1,
      previousValue: 'false',
      value: true,
    },
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true
    },
  }
  act(() => {
    host.props.onInputChange(event)
  })
  expect(event.defaultPrevented).toBe(true)
  expect(host.props.configuration).toMatchObject({
    value: 'false',
    checkboxEventCount: 1,
  })
  page.rerender(scene('second'))
  expect(host.props.configuration.checkboxID).not.toBe(checkboxID)
  act(() => {
    host.props.onInputChange({
      nativeEvent: { ...event.nativeEvent, checkboxEventCount: 2 },
    })
  })
  expect(changed).not.toHaveBeenCalled()
})
