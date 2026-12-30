import { expect, test, vi } from 'vitest'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  createTokens,
  getConfig,
  getTokens,
  View,
} from 'thestralui/styling'
import { simplifiedGetSplitStyles } from './utils'
import { getMergedInlineTheme } from '../../packages/thestralui/src/setup/styling/theme-update'

const base = getDefaultThestralUIConfig('native')
const conf = createThestralUI({
  ...base,
  tokens: {
    ...base.tokens,
    poster: { caption: 65 },
    space: { ...base.tokens.space, gutter: 22 },
    color: { ...base.tokens.color, ink: '#334455' },
    boxShadow: { ink: '0px 0px 5px red' },
  },
  variables: { height: 'poster.caption', tile: 'height', stroke: 1, thickness: 1 },
})
test('a qualified custom scale is used even for properties with a default category', () => {
  const { style } = simplifiedGetSplitStyles(
    View,
    { width: 'poster.caption', height: 'space.gutter' },
    { noClass: true }
  )
  expect(style).toMatchObject({ width: 65, height: 22 })
})
test('config and ThemeUpdate chains share qualified lookup rules', () => {
  const parent = getConfig().themes.light
  const merged = getMergedInlineTheme(
    parent,
    { values: { stroke: 'poster.caption', thickness: 'stroke' } },
    'light',
    conf
  )
  expect(parent.tile.val).toBe(65)
  expect(merged.thickness.val).toBe(65)
})
test('a val and needsPx pair of token names does not discard siblings', () => {
  const result = createTokens({ track: { val: 12, needsPx: 8, tick: 4 } })
  expect(result.track.tick.val).toBe(4)
  expect(result.track.val.val).toBe(12)
})
test('an isVar token key cannot masquerade as a parsed variable', () => {
  const result = createTokens({ track: { isVar: 1, tick: 4 } })
  expect(result.track.tick.val).toBe(4)
  expect(result.track.isVar.val).toBe(1)
})
test('a second initialized config supersedes removed tokens in the first module', async () => {
  const before = getConfig()
  expect(getTokens().poster.caption.val).toBe(65)
  vi.resetModules()
  const other = await import('@thestralui/ui/styling/config')
  try {
    const remaining = { ...before.tokensParsed }
    delete remaining.poster
    other.setConfig({ ...before, tokensParsed: remaining })
    expect(getTokens().poster).toBeUndefined()
  } finally {
    other.setConfig(before)
  }
})
