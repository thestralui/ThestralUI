import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { getNativeCapabilities } from 'thestralui/styling'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Progress } from '@thestralui/ui/components/feedback/progress/index'
import { render } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { expect, test } from 'vitest'
import { Progress as StyledProgress } from '@thestralui/ui/components/feedback/progress/progress.skin'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = getNativeCapabilities().platform === 'android'

test('explicit native progress sizes reach the track and clear on reuse', () => {
  const scene = (size?: 'lg' | number) => (
    <ThestralUIProvider config={config}>
      <Progress native size={size} value={50} />
      <StyledProgress native size={size} value={null} />
    </ThestralUIProvider>
  )
  const page = render(scene('lg'))
  const bars = () =>
    page.UNSAFE_root.findAllByType(
      (android ? 'MaterialProgressView' : 'SystemProgressView') as never
    )
  expect(bars()).toHaveLength(2)
  for (const bar of bars()) {
    expect(bar.props.configuration.trackThickness).toBe(12)
    expect(StyleSheet.flatten(bar.props.style).height).toBe(android ? 12 : 24)
  }
  page.rerender(scene(32))
  for (const bar of bars()) expect(bar.props.configuration.trackThickness).toBe(8)
  page.rerender(scene())
  for (const bar of bars()) {
    expect(bar.props.configuration.trackThickness).toBeUndefined()
    expect(StyleSheet.flatten(bar.props.style).height).toBe(android ? 4 : 24)
  }
})
