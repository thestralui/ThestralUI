import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Tooltip } from '@thestralui/ui/components/overlays/tooltip/index'
import { test, expect, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const host =
  process.env.TEST_NATIVE_PLATFORM === 'android' ? 'MaterialTooltipView' : 'TooltipView'

test('a default tooltip shows and speaks its explanation while the trigger keeps its short name', () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <Tooltip>
        <Tooltip.Trigger aria-label="Pin">
          <View testID="control" role="button" />
        </Tooltip.Trigger>
        <Tooltip.Content>Keep this trip at the top</Tooltip.Content>
      </Tooltip>
    </ThestralUIProvider>
  )
  const control = screen.getByTestId('control')
  const popup = screen.UNSAFE_getByType(host as never)
  expect.soft(popup.props.text).toBe('Keep this trip at the top')
  expect.soft(control.props.accessibilityHint).toBe('Keep this trip at the top')
  expect.soft(control.props['aria-label'] ?? control.props.accessibilityLabel).toBe('Pin')
})

test('content nested in a fragment supplies both a system popup and a spoken hint', () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <Tooltip>
        <Tooltip.Trigger>
          <View testID="control" />
        </Tooltip.Trigger>
        <>
          <Tooltip.Content>Print report</Tooltip.Content>
        </>
      </Tooltip>
    </ThestralUIProvider>
  )
  expect(screen.UNSAFE_getByType(host as never).props.text).toBe('Print report')
  expect(screen.getByTestId('control').props.accessibilityHint).toBe('Print report')
})
