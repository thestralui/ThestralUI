import { render } from '@testing-library/react-native'
import { defaultConfig as v5 } from 'thestralui/presets/v5'
import { defaultConfig as v6 } from 'thestralui/presets/v6'
import { createFont, createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Input, Text, TextArea } from 'thestralui'
import { describe, expect, test } from 'vitest'

export function testNativeFontFamilies(systemFamily: string) {
  // The Node entry supplies the CSS stacks an app can share with its native build.
  const { defaultConfig: webV6 } = require(require.resolve('thestralui/presets/v6')) as {
    defaultConfig: typeof v6
  }
  const custom = {
    ...v6,
    fonts: {
      body: createFont({
        ...v6.fonts.body,
        family: "'Brand\\'s, Sans', system-ui, sans-serif",
        face: { 700: { italic: 'BrandSans-BoldItalic' } },
      }),
      alternate: createFont({
        size: { 1: 16 },
        family: '"Brand\'s, Sans", serif',
        face: { 700: { italic: 'Alternate-BoldItalic' } },
      }),
    },
  }

  for (const [name, config, expectedFamily] of [
    ['v5', v5, systemFamily],
    ['v6', v6, systemFamily],
    ['v6 web fonts', { ...v6, fonts: webV6.fonts }, systemFamily],
    ['custom', custom, "Brand's, Sans"],
  ] as const) {
    describe(name, () => {
      function hostStyles(
        family: string,
        weightAndStyle: { fontWeight?: '400' | '700'; fontStyle?: 'italic' } = {}
      ) {
        const font = { fontFamily: family }
        // Input and TextArea obtain the body family from their default skin.
        const inputFont = family === 'body' ? {} : font
        const tree = render(
          <ThestralUIProvider config={createThestralUI(config)} defaultTheme="light">
            <Text testID="text" {...font} {...weightAndStyle}>
              Text
            </Text>
            <Input testID="input" {...inputFont} {...weightAndStyle} />
            <TextArea testID="textarea" {...inputFont} {...weightAndStyle} />
          </ThestralUIProvider>
        )
        return ['text', 'input', 'textarea'].map((id) => {
          const style = tree.getByTestId(id, { includeHiddenElements: true }).props.style
          return Object.assign({}, ...[style].flat(Infinity))
        })
      }

      test.each(Object.keys(config.fonts))('%s reaches every native text host', (key) => {
        expect(hostStyles(key).map((style) => style.fontFamily)).toEqual([
          expectedFamily,
          expectedFamily,
          expectedFamily,
        ])
      })

      if (config === custom) {
        test.each([
          ['body', 'BrandSans-BoldItalic'],
          ['alternate', 'Alternate-BoldItalic'],
          ['$alternate', 'Alternate-BoldItalic'],
        ])('%s selects its own face when native families coincide', (key, face) => {
          for (const style of hostStyles(key, {
            fontWeight: '700',
            fontStyle: 'italic',
          })) {
            expect(style.fontFamily).toBe(face)
            expect(style.fontWeight).toBeUndefined()
            expect(style.fontStyle).toBeUndefined()
          }
        })
        test('a weight without a registered face falls back to the native family', () => {
          for (const style of hostStyles('body', { fontWeight: '400' })) {
            expect(style.fontFamily).toBe("Brand's, Sans")
          }
        })
      }
    })
  }
}
