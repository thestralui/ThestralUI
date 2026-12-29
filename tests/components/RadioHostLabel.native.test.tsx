import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a radio forwards the relationship to its external label without a second visible title', () => {
  const page = mount(
    <RadioGroup native>
      <RadioGroup.Item
        value="raw"
        labelledBy="caption"
        accessibilityHint="Select this plan"
      />
    </RadioGroup>
  )
  const host = page.UNSAFE_root.findByType('SystemInputView' as never)
  expect(host.props.configuration.labelledBy).toBe('caption')
  expect(host.props.configuration.label).toBe('')
  expect(host.props.accessibilityHint).toBe('Select this plan')
})
