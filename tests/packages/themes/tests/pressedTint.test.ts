import { expect, test } from 'bun:test'
import { themes } from '@thestralui/themes/generated'
function luminance(color: string) {
  const [r, g, b] = Bun.color(color, '[rgb]')!
    .map((c) => c / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
test('ordinary text stays legible against a pressed red panel at level three', () => {
  const theme = themes.light_red_level3
  const text = luminance(theme.color)
  const surface = luminance(theme['background-press'])
  expect((surface + 0.05) / (text + 0.05)).toBeGreaterThanOrEqual(4.5)
})
