import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  ThestralUIProvider,
  View,
  setupHooks,
} from 'thestralui/styling'
import { pressEvent } from '@thestralui/test-native/pressEvent'
import { act, render } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'
import { getBaseViews } from '../../packages/platforms/native/src/rendering/base-views'
setupHooks({ getBaseViews })
const config = createThestralUI(getDefaultThestralUIConfig('native'))
function mount(props: Record<string, unknown>) {
  const scene = (values: Record<string, unknown>) => (
    <ThestralUIProvider config={config}>
      <View testID="row" {...values} />
    </ThestralUIProvider>
  )
  const screen = render(scene(props))
  return {
    host: () => screen.getByTestId('row', { includeHiddenElements: true }).props,
    update: (next: Record<string, unknown>) =>
      screen.rerender(scene({ ...props, ...next })),
  }
}
test('reusing a host for another id cancels an active press', async () => {
  const press = vi.fn()
  const { host, update } = mount({ id: 'one', nativeID: 'constant', onPress: press })
  await act(async () => {
    host().onResponderGrant(pressEvent())
  })
  update({ id: 'two' })
  await act(async () => {
    host().onResponderRelease(pressEvent())
  })
  expect(press).not.toHaveBeenCalled()
})
test('disabling mid-contact delivers one balancing press-out and no action', async () => {
  const onPress = vi.fn(),
    onPressIn = vi.fn(),
    onPressOut = vi.fn()
  const { host, update } = mount({ onPress, onPressIn, onPressOut })
  await act(async () => {
    host().onResponderGrant(pressEvent())
  })
  expect(onPressIn).toHaveBeenCalledOnce()
  update({ disabled: true })
  expect(onPressOut).toHaveBeenCalledOnce()
  expect(onPress).not.toHaveBeenCalled()
})
test('disabled views still forward focus, blur and hover notifications', () => {
  const handlers = {
    onFocus: vi.fn(),
    onBlur: vi.fn(),
    onHoverIn: vi.fn(),
    onHoverOut: vi.fn(),
    onMouseEnter: vi.fn(),
    onMouseLeave: vi.fn(),
  }
  const { host } = mount({ ...handlers, disabled: true })
  for (const key of ['onFocus', 'onBlur', 'onMouseEnter', 'onMouseLeave'])
    host()[key]?.({})
  for (const [key, handler] of Object.entries(handlers))
    expect(handler, key).toHaveBeenCalledOnce()
})
test('invisible actions are excluded from navigation and the accessibility tree', () => {
  const { host } = mount({ onPress: vi.fn(), visibility: 'hidden', tabIndex: 0 })
  expect(host().tabIndex).toBe(-1)
  expect(host().accessibilityElementsHidden).toBe(true)
  expect(host().importantForAccessibility).toBe('no-hide-descendants')
})
