import { cleanup, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, Text, View } from '@thestralui/core'
import { Fieldset } from 'thestralui'
import { afterEach, expect, test } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
afterEach(cleanup)

test('native fieldset wraps literal runs in text hosts', () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <Fieldset testID="group">
        Contact {2}
        <View />
      </Fieldset>
    </ThestralUIProvider>
  )
  expect(screen.getByText('Contact 2').type).toBe('Text')
})
const style = (node: { props: { style?: unknown } }) =>
  Object.assign({}, ...[node.props.style].flat(Infinity))

test('native horizontal fieldsets can wrap wide localized controls', () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <Fieldset horizontal testID="group" width={150}>
        <View width={110} />
        <View width={110} />
      </Fieldset>
    </ThestralUIProvider>
  )
  expect(style(screen.getByTestId('group'))).toMatchObject({
    flexDirection: 'row',
    flexWrap: 'wrap',
  })
})

test('a false conditional horizontal override resets the row and alignment', () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <Fieldset horizontal={{ default: true, native: false }} testID="group">
        <View />
      </Fieldset>
    </ThestralUIProvider>
  )
  const frame = style(screen.getByTestId('group'))
  expect(frame.flexDirection).toBe('column')
  expect(frame.alignItems).toBe('stretch')
})

test('a legend names its native group without collapsing nested controls', () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <Fieldset testID="group">
        <Text render="legend">Options</Text>
        <View testID="control" role="button" />
      </Fieldset>
    </ThestralUIProvider>
  )
  const group = screen.getByTestId('group')
  expect(group.props).toMatchObject({ role: 'group', accessibilityLabel: 'Options' })
  expect(group.props.accessible).not.toBe(true)
  expect(screen.getByTestId('control').props.role).toBe('button')
})
