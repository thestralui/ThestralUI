import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Checkbox } from 'thestralui'
import { render } from '@testing-library/react-native'
import { expect, test } from 'vitest'
const config = createThestralUI(defaultConfig)
function Check({ size = 24 }: { size?: number }) {
  return <View width={size} testID="check" />
}
test.each(['xs', 'sm'] as const)(
  'a %s checkbox keeps a default glyph inside the painted square',
  (size) => {
    const page = render(
      <ThestralUIProvider config={config}>
        <Checkbox size={size} checked testID="box">
          <Checkbox.Indicator>
            <Check />
          </Checkbox.Indicator>
        </Checkbox>
      </ThestralUIProvider>
    )
    const style = (id: string) =>
      Object.assign({}, ...[page.getByTestId(id).props.style].flat(Infinity))
    expect(style('check').width).toBeLessThan(style('box').width - 2)
  }
)
