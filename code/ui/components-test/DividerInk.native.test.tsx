import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { Separator } from 'thestralui'
import { render } from '@testing-library/react-native'
import { expect, test } from 'vitest'
import { paintedColor } from './nativePaint'
const config = createThestralUI(defaultConfig)
function luminance(c: string) {
  const [r, g, b] = (c.slice(1).match(/[a-f\d]{2}/gi) ?? []).map((pair) => {
    const x = parseInt(pair, 16) / 255
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
test.each(['light', 'dark'] as const)(
  'a drawn line is distinguishable from the %s surface',
  (theme) => {
    const page = render(
      <ThestralUIProvider config={config} defaultTheme={theme}>
        <View backgroundColor="background" testID="surface">
          <Separator testID="line" />
        </View>
      </ThestralUIProvider>
    )
    const style = (id: string) =>
      Object.assign({}, ...[page.getByTestId(id).props.style].flat(Infinity))
    const a = luminance(paintedColor(style('surface').backgroundColor, theme)),
      b = luminance(paintedColor(style('line').borderBottomColor, theme))
    expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toBeGreaterThanOrEqual(3)
  }
)
