import { expect, test } from 'vitest'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, getConfig, View } from 'thestralui/styling'
import { resolveVariableValueToCSS } from '@thestralui/ui/styling/theme/variables'
import { simplifiedGetSplitStyles } from './utils'

const base = getDefaultThestralUIConfig('web')
createThestralUI({
  ...base,
  tokens: { ...base.tokens, poster: { caption: 65, 'title.small': 88 } },
})
const config = getConfig()
test('web widths and inline CSS variables bind to their explicitly chosen scale', () => {
  const { style } = simplifiedGetSplitStyles(
    View,
    { width: 'poster.caption', height: 'poster.title.small' },
    { noClass: true }
  )
  expect(style?.width).toBe(config.tokensParsed.poster.caption.variable)
  expect(style?.height).toBe(config.tokensParsed.poster['title.small'].variable)
})
test('web inline variables retain the qualified token CSS reference', () => {
  expect(resolveVariableValueToCSS('height', 'poster.caption', config)).toBe(
    config.tokensParsed.poster.caption.variable
  )
})
