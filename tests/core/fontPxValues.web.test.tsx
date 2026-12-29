process.env.THESTRALUI_TARGET = 'web'

import { describe, expect, test } from 'vitest'
import { createThestralUI } from '../../packages/thestralui/src/entries/styling'
import { isVariable } from '@thestralui/ui/styling/createVariable'

function parsedScaleValue(value: unknown) {
  if (!isVariable(value)) throw new Error('Expected a parsed scale variable')
  return value
}

const baseConfig = (fontSize: any, fontLineHeight: any, sizeTokens: any) => ({
  tokens: {
    color: { background: '#fff', color: '#000' },
    size: sizeTokens,
    space: { 4: 18 },
    radius: { 4: 9 },
    zIndex: { 4: 400 },
  },
  fonts: {
    body: {
      family: 'System',
      size: fontSize,
      lineHeight: fontLineHeight,
    },
  },
  themes: { light: { background: '#fff', color: '#000' } },
  settings: { defaultFont: 'body' },
})

describe('px string font values', () => {
  test('"Npx" font size + lineHeight strings normalize to the same numbers as raw numbers', () => {
    const numeric = createThestralUI(
      baseConfig({ 4: 15, 5: 20 }, { 4: 23, 5: 28 }, { 4: 44, 5: 52 })
    )
    const pxStrings = createThestralUI(
      baseConfig({ 4: '15px', 5: '20px' }, { 4: '23px', 5: '28px' }, { 4: 44, 5: 52 })
    )

    const numFont = numeric.fontsParsed['body']
    const pxFont = pxStrings.fontsParsed['body']

    const pxSize = parsedScaleValue(pxFont.size[4])
    const numericSize = parsedScaleValue(numFont.size[4])
    const pxHeight = parsedScaleValue(pxFont.lineHeight?.[4])
    const numericHeight = parsedScaleValue(numFont.lineHeight?.[4])

    // values match exactly as numbers
    expect(pxSize.val).toBe(15)
    expect(parsedScaleValue(pxFont.size[5]).val).toBe(20)
    expect(pxHeight.val).toBe(23)
    expect(numericSize.val).toBe(15)
    expect(pxSize.val).toBe(numericSize.val)
    expect(pxHeight.val).toBe(numericHeight.val)

    // px string variant is flagged needsPx so web keeps the px unit
    expect(pxSize.needsPx).toBe(true)
    expect(numericSize.needsPx).toBeFalsy()
  })

  test('a "Npx" size token normalizes to a number with needsPx', () => {
    const conf = createThestralUI(baseConfig({ 4: 15 }, { 4: 23 }, { 4: '44px', 5: 52 }))
    expect(conf.tokensParsed.size['4'].val).toBe(44)
    expect(conf.tokensParsed.size['4'].needsPx).toBe(true)
  })
})
