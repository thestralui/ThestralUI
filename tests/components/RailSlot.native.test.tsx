import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { View } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('the supplied slider child is the measured rail and contains the responder', () => {
  const page = mount(
    <Slider asChild testID="rail">
      <View accessibilityHint="authored">
        <Slider.Thumb />
      </View>
    </Slider>
  )
  const host = page.getByTestId('rail')
  expect(host.props.accessibilityHint).toBe('authored')
  expect(host.props.onLayout).toBeTypeOf('function')
  expect(
    host.findAll(
      (n) => typeof n.type === 'string' && n.props.onMoveShouldSetResponderCapture
    )
  ).toHaveLength(1)
})
