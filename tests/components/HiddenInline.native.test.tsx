import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { VisuallyHidden } from '@thestralui/ui/components/typography/visually-hidden/index'
import { Text } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('inline hidden content masks glyphs inside a native paragraph', () => {
  const page = mount(
    <Text>
      Visible <VisuallyHidden testID="hidden">private caption</VisuallyHidden>
    </Text>
  )
  const run = page.getByTestId('hidden')
  const masks = run.findAll(
    (node) => typeof node.type === 'string' && node.props.style?.opacity === 0
  )
  expect(masks.length).toBeGreaterThan(0)
})
