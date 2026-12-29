import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { beforeAll, expect, test } from 'vitest'
import { createThestralUI, Text } from 'thestralui/styling'
import { simplifiedGetSplitStyles } from './utils'

beforeAll(() => createThestralUI(getDefaultThestralUIConfig()))
const shadow = {
  textShadowColor: 'hover:red',
  textShadowRadius: 2,
  textShadowOffset: { width: 4, height: 5 },
}

test('composing a hover shadow never paints it at rest', () => {
  const result = simplifiedGetSplitStyles(Text, shadow)
  const rules = Object.values(result.rulesToInsert || {})
    .flatMap((rule) => rule[4] || [])
    .filter((rule) => rule.includes('text-shadow'))
  expect(rules).toHaveLength(1)
  expect(rules[0]).toContain(':hover')
  expect(rules[0]).toContain('4px 5px 2px red')
})
test('conditional text shadows preserve baseline values and dimensions', () => {
  const value = { ...shadow, textShadowColor: 'blue hover:red' }
  const result = simplifiedGetSplitStyles(Text, value)
  const css = Object.values(result.rulesToInsert || {})
    .flatMap((rule) => rule[4] || [])
    .join('')
  expect(css).toContain('4px 5px 2px blue')
  expect(css).toMatch(/:hover[^}]*4px 5px 2px red/)
})

test('a hover radius changes only the conditional shadow', () => {
  const result = simplifiedGetSplitStyles(Text, {
    textShadowColor: 'red',
    textShadowRadius: '1px hover:10px',
    textShadowOffset: { width: 2, height: 2 },
  })
  const rules = Object.values(result.rulesToInsert || {})
    .flatMap((rule) => rule[4] || [])
    .filter((rule) => rule.includes('text-shadow'))
  expect(rules.filter((rule) => !rule.includes(':hover')).join('')).toContain(
    '2px 2px 1px red'
  )
  expect(rules.filter((rule) => rule.includes(':hover')).join('')).toContain(
    '2px 2px 10px red'
  )
})
