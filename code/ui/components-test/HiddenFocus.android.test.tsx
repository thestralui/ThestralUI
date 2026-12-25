import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { test, expect } from 'vitest'
import { VisuallyHidden } from '@thestralui/visually-hidden'
import type { ViewProps as RNViewProps } from '@thestralui/react-native-types'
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
