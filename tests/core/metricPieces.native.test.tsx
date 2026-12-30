import { expect, test } from 'vitest'
import { Text, createFont, createThestralUI, getConfig, style } from 'thestralui/styling'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { simplifiedGetSplitStyles } from './utils'
const defaults = getDefaultThestralUIConfig('native')
createThestralUI({
  ...defaults,
  fonts: {
    ...defaults.fonts,
    body: createFont({ family: 'Body', size: { alias: 17 } }),
    other: createFont({ family: 'Other', size: { alias: 29 } }),
  },
})
test('one theme can resolve a shared metric under different fonts', () => {
  const piece = style({ fontSize: 'alias' as never })
  const theme = getConfig().themes.light
  const size = (fontFamily: string) =>
    simplifiedGetSplitStyles(
      Text,
      { fontFamily, style: piece },
      { theme, themeName: 'light' }
    ).style
  expect(size('body')).toMatchObject({ fontSize: 17 })
  expect(size('other')).toMatchObject({ fontSize: 29 })
})
