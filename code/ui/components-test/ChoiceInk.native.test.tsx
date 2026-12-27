import { defaultConfig } from '@thestralui/config/v6'
import {
  createThestralUI,
  ThestralUIProvider,
  getVariableValue,
  useTheme,
  View,
} from '@thestralui/core'
import { Checkbox, RadioGroup } from 'thestralui'
import { render } from '@testing-library/react-native'
import { expect, test } from 'vitest'
import { paintedColor } from './nativePaint'
const config = createThestralUI(defaultConfig)
function Ink({ size = 24 }: { size?: number }) {
  const palette = useTheme()
  return (
    <View
      testID="ink"
      width={size}
      height={size}
      backgroundColor={String(getVariableValue(palette.color))}
    />
  )
}
function luminance(c: string) {
  const rgb = c.startsWith('#')
    ? (c.slice(1).match(/[\da-f]{2}/gi) ?? []).map((v) => parseInt(v, 16))
    : (c.match(/[\d.]+/g)?.map(Number) ?? [])
  const [r, g, b] = rgb.map((raw) => {
    const x = raw / 255
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a: string, b: string) {
  const l = luminance(a),
    r = luminance(b)
  return (Math.max(l, r) + 0.05) / (Math.min(l, r) + 0.05)
}
test.each(['light', 'dark'] as const)(
  'a %s checked glyph and empty radio have visible contrast',
  (theme) => {
    const page = render(
      <ThestralUIProvider config={config} defaultTheme={theme}>
        <Checkbox checked testID="box">
          <Checkbox.Indicator>
            <Ink />
          </Checkbox.Indicator>
        </Checkbox>
        <RadioGroup>
          <RadioGroup.Item value="a" testID="radio" />
        </RadioGroup>
      </ThestralUIProvider>
    )
    const paint = (id: string) =>
      Object.assign(
        {},
        ...[
          page
            .getByTestId(id)
            .find((n) => typeof n.type === 'string' && n.props.style?.backgroundColor)
            ?.props.style,
        ].flat(Infinity)
      )
    const box = paint('box'),
      radio = paint('radio'),
      ink = paint('ink')
    expect
      .soft(
        contrast(
          paintedColor(ink.backgroundColor, theme),
          paintedColor(box.backgroundColor, theme)
        )
      )
      .toBeGreaterThanOrEqual(3)
    expect
      .soft(
        contrast(
          paintedColor(radio.borderTopColor, theme),
          paintedColor(radio.backgroundColor, theme)
        )
      )
      .toBeGreaterThanOrEqual(3)
  }
)

test.each(['light', 'dark'] as const)(
  'the selected radio mark in %s meets non-text contrast',
  (theme) => {
    const page = render(
      <ThestralUIProvider config={config} defaultTheme={theme}>
        <RadioGroup defaultValue="chosen">
          <RadioGroup.Item testID="selected" value="chosen">
            <RadioGroup.Indicator testID="dot" />
          </RadioGroup.Item>
        </RadioGroup>
      </ThestralUIProvider>
    )
    const paint = (id: string) =>
      page
        .getByTestId(id)
        .find(
          (node) => typeof node.type === 'string' && node.props.style?.backgroundColor
        ).props.style.backgroundColor
    const ink = paintedColor(paint('dot'), theme),
      fill = paintedColor(paint('selected'), theme)
    expect(contrast(ink, fill)).toBeGreaterThanOrEqual(3)
  }
)
