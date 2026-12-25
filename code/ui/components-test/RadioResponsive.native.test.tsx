import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { RadioGroup } from '@thestralui/radio-group'
import { render } from '@testing-library/react-native'
import { test, expect } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('a responsive horizontal native radio group does not collapse into a vertical UIKit list', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <RadioGroup native testID="group" orientation="horizontal hover:vertical">
        <RadioGroup.Item value="a" />
        <RadioGroup.Item value="b" />
      </RadioGroup>
    </ThestralUIProvider>
  )
  const style = Object.assign(
    {},
    ...[page.getByTestId('group').props.style].flat(Infinity)
  )
  expect(style.flexDirection).toBe('row')
  expect(page.UNSAFE_root.findAllByType('SystemInputView' as never)).toHaveLength(2)
})
