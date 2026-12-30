import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { VisuallyHidden } from '@thestralui/ui/components/typography/visually-hidden/index'
import type { ViewProps as RNViewProps } from '@thestralui/ui/styling/types/native/index'
import { render } from '@testing-library/react-native'
const nativeFocus: Pick<RNViewProps, 'focusable'> = { focusable: true }
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a clipped Android action stays readable without receiving keyboard focus', () => {
  const page = mount(
    <VisuallyHidden testID="hidden" onPress={() => {}} {...nativeFocus}>
      Action
    </VisuallyHidden>
  )
  const host = page.getByTestId('hidden')
  expect(host.props.focusable).toBe(false)
  expect(host.props.accessible).toBe(true)
})

test('passive Android annotations opt into reader focus without enabling text input focus', () => {
  const page = mount(<VisuallyHidden testID="caption">Hidden caption</VisuallyHidden>)
  // Both Android text managers set isFocusable from accessible. The separate
  // focusable prop only controls View hosts.
  expect(page.getByTestId('caption').props).toMatchObject({
    accessible: false,
    importantForAccessibility: 'yes',
    screenReaderFocusable: true,
  })
  expect(page.getByText('Hidden caption')).toBeTruthy()
})
