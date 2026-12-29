import { expect, test } from 'vitest'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, Text } from 'thestralui/styling'
import { simplifiedGetSplitStyles } from './utils'
const base = getDefaultThestralUIConfig('native')

createThestralUI({
  ...base,
  tokens: { ...base.tokens, editorial: { body: 21, leading: 28, tracking: 2 } },
})
test('explicit dimensions override family defaults for font metrics', () => {
  const { style } = simplifiedGetSplitStyles(
    Text,
    {
      fontSize: 'editorial.body',
      lineHeight: 'editorial.leading',
      letterSpacing: 'editorial.tracking',
    },
    { noClass: true }
  )
  expect(style).toMatchObject({ fontSize: 21, lineHeight: 28, letterSpacing: 2 })
})
