import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { VisuallyHidden } from '@thestralui/ui/components/typography/visually-hidden/index'
import { Text } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('slotted hidden native text is clipped without losing its text host', () => {
  const page = mount(
    <VisuallyHidden asChild>
      <Text testID="slot">details</Text>
    </VisuallyHidden>
  )
  expect(page.getByTestId('slot').props.style).toMatchObject({
    position: 'absolute',
    overflow: 'hidden',
    width: 1,
  })
})

test('a slotted caption can reserve space without showing its colored text', () => {
  const page = mount(
    <VisuallyHidden asChild preserveDimensions>
      <Text accessible testID="caption" color="red">
        Private
      </Text>
    </VisuallyHidden>
  )
  const target = page.getByTestId('caption')
  expect(target.props.accessible).toBe(true)
  expect(target.props.style?.opacity).not.toBe(0)
  expect(
    target.findAll(
      (node) => typeof node.type === 'string' && node.props.style?.opacity === 0
    )
  ).toHaveLength(1)
})
