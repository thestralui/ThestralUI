import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, View, createThestralUI } from '@thestralui/core'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(cleanup)

test.each(['mouse', 'touch'])(
  'a disabled interval retires a pending %s click but leaves keyboard and fresh presses available',
  (kind) => {
    const press = vi.fn()
    const target = (disabled: boolean) => (
      <ThestralUIProvider config={config}>
        <View disabled={disabled} onPress={press} testID="target" />
      </ThestralUIProvider>
    )
    const view = render(target(false))
    const host = view.getByTestId('target')
    const contact = { changedTouches: [{ identifier: 1 }] }
    const down = () =>
      kind === 'mouse'
        ? fireEvent.mouseDown(host, { button: 0 })
        : fireEvent.touchStart(host, contact)
    const up = () => {
      if (kind === 'mouse') fireEvent.mouseUp(host, { button: 0 })
      else fireEvent.touchEnd(host, contact)
      fireEvent.click(host, { detail: 1 })
    }
    down()
    view.rerender(target(true))
    view.rerender(target(false))
    up()
    expect(press).not.toHaveBeenCalled()
    fireEvent.click(host, { detail: 0 })
    expect(press).toHaveBeenCalledOnce()
    down()
    up()
    expect(press).toHaveBeenCalledTimes(2)
  }
)
