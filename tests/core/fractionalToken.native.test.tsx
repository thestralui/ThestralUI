import { expect, test } from 'vitest'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, View } from 'thestralui/styling'
import { simplifiedGetSplitStyles } from './utils'
const base = getDefaultThestralUIConfig('native')

createThestralUI({
  ...base,
  tokens: { ...base.tokens, size: { ...base.tokens.size, 1: 24, '1/2': 12 } },
})
test('a fractional size key remains distinct from opacity on a color', () => {
  const { style } = simplifiedGetSplitStyles(
    View,
    { width: '1/2', height: 'size.1/2' },
    { noClass: true }
  )
  expect(style?.width).toBe(12)
  expect(style?.height).toBe(12)
})
