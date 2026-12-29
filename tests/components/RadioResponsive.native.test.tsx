import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { RadioGroup } from '@thestralui/radio-group'
import { render } from '@testing-library/react-native'
import { test, expect } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('a responsive horizontal native radio group does not collapse into a vertical UIKit list', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <View testID="parent">
        <RadioGroup
          native
          testID="group"
          orientation="horizontal hover:vertical"
          width="75%"
          flexGrow={1}
        >
          <RadioGroup.Item value="a" />
          <RadioGroup.Item value="b" />
        </RadioGroup>
      </View>
    </ThestralUIProvider>
  )
  const group = page.getByTestId('group')
  let parent = group.parent
  while (parent && typeof parent.type !== 'string') parent = parent.parent
  expect(parent?.props.testID).toBe('parent')
  const style = Object.assign({}, ...[group.props.style].flat(Infinity))
  expect(style).toMatchObject({ flexDirection: 'row', width: '75%', flexGrow: 1 })
  expect(page.UNSAFE_root.findAllByType('SystemInputView' as never)).toHaveLength(2)
})
