import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { test, expect } from 'vitest'
import { Progress } from '@thestralui/progress'
import { render, act } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('drawn indeterminate progress is marked busy and displays a visible band', () => {
  const page = mount(
    <Progress testID="track" value={null}>
      <Progress.Indicator testID="band" />
    </Progress>
  )
  const track = page.getByTestId('track')
  act(() => track.props.onLayout({ nativeEvent: { layout: { width: 180 } } }))
  expect(track.props.accessibilityState?.busy ?? track.props['aria-busy']).toBe(true)
  const style = Object.assign(
    {},
    ...[page.getByTestId('band').props.style].flat(Infinity)
  )
  expect(style.width).not.toBe('200%')
})
