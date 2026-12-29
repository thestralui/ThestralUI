import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { VisuallyHidden } from '@thestralui/ui/components/typography/visually-hidden/index'
import { Text } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('independently named children keep separate native accessibility nodes', () => {
  const page = mount(
    <VisuallyHidden testID="group">
      <Text accessible accessibilityLabel="Status" testID="one">
        Open
      </Text>
      <Text accessible accessibilityLabel="Date" testID="two">
        Today
      </Text>
    </VisuallyHidden>
  )
  expect(page.getByTestId('group').props.accessible).toBe(false)
  expect(page.getByTestId('one').props.accessible).toBe(true)
  expect(page.getByTestId('two').props.accessible).toBe(true)
})

test('reserving space for separately named text still hides its ink', () => {
  const page = mount(
    <VisuallyHidden preserveDimensions testID="group">
      <Text accessible accessibilityLabel="Status" testID="one" color="red">
        Open
      </Text>
      <Text accessible accessibilityLabel="Date" testID="two" color="blue">
        Today
      </Text>
    </VisuallyHidden>
  )
  expect(page.getByTestId('group').props.accessible).toBe(false)
  for (const id of ['one', 'two']) {
    const target = page.getByTestId(id)
    expect(target.props.accessible).toBe(true)
    expect(target.props.style?.opacity).not.toBe(0)
    const hiddenInk = target.findAll(
      (node) => typeof node.type === 'string' && node.props.style?.opacity === 0
    )
    expect(hiddenInk).toHaveLength(1)
  }
})
