import { expect, test } from 'vitest'
import { createThestralUI, Text } from 'thestralui/styling'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { Spacer } from '@thestralui/ui/components/layout/spacer/index'
import { simplifiedGetSplitStyles as split } from './utils'

createThestralUI(getDefaultThestralUIConfig('web'))

test('style tokens and active responsive families select matching font metrics', () => {
  expect(split(Text, { style: { fontFamily: 'heading' } }).fontFamily).toBe('heading')
  for (const sm of [true, false]) {
    const result = split(Text, { fontFamily: 'body sm:heading' }, { mediaState: { sm } })
    expect(result.fontFamily).toBe(sm ? 'heading' : 'body')
    expect(result.hasMedia).toContain('sm')
  }
})

test.each([false, 0])('line limits clear both kinds of clamp for %s', (off) => {
  for (const base of [1, 3]) {
    const result = split(
      Text,
      { numberOfLines: { default: base, sm: off } },
      { noClass: true, mediaState: { sm: true } }
    )
    expect(result.style).toMatchObject({
      whiteSpace: 'normal',
      overflow: 'visible',
      WebkitLineClamp: 'unset',
      display: 'unset',
    })
  }
})

test('responsive spacers can retract size or swap the constrained axis', () => {
  const options = { noClass: true, mediaState: { sm: true } }
  expect
    .soft(split(Spacer, { size: { default: 24, sm: false } }, options).style)
    .toMatchObject({ width: 0, height: 0 })
  expect
    .soft(split(Spacer, { size: 24, direction: 'horizontal sm:vertical' }, options).style)
    .toMatchObject({ height: 24, maxWidth: 0, maxHeight: 'unset' })
  expect
    .soft(split(Spacer, { size: 24, direction: 'vertical sm:horizontal' }, options).style)
    .toMatchObject({ width: 24, maxHeight: 0, maxWidth: 'unset' })
})
