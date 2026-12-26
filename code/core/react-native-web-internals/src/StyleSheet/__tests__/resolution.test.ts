// @vitest-environment node
import { StyleSheet } from '@thestralui/react-native-web-internals'
import { expect, test } from 'vitest'

test('getSheet returns the shared server stylesheet including newly created rules', () => {
  const initial = StyleSheet.getSheet()
  expect(initial.id).toBe('react-native-stylesheet')
  expect(initial.textContent).toContain('body{margin:0;}')
  const root = { width: 137 }
  const styles = StyleSheet.create({ root })
  expect(styles.root).toBe(root)
  const [className, inline] = StyleSheet(styles.root)
  expect(className).toMatch(/^r-\S+$/)
  expect(inline).toBeNull()
  const rule = `.${className}{width:137px;}`
  expect(initial.textContent).not.toContain(rule)
  expect(StyleSheet.getSheet().textContent).toContain(rule)
  expect(StyleSheet.flatten(styles.root)).toEqual({ width: 137 })
})

test('StyleSheet resolves nested compiled and inline styles in precedence order', () => {
  expect(StyleSheet([false, null, undefined, []])).toEqual(['', null])
  const compiled = { $$css: true, width: 'wide', height: 'tall', opacity: 'dim' }
  const dynamic = { width: 8, height: null, marginStart: 4 }
  expect(StyleSheet([compiled, [false, dynamic]], { writingDirection: 'rtl' })).toEqual([
    'dim',
    { width: '8px', marginRight: '4px' },
  ])
  expect(StyleSheet([dynamic, compiled])).toEqual([
    'wide tall dim',
    { marginLeft: '4px' },
  ])
})

test('created logical styles select the rule for the requested writing direction', () => {
  const { root } = StyleSheet.create({ root: { marginStart: 17 } })
  const [ltr] = StyleSheet(root)
  const [rtl] = StyleSheet(root, { writingDirection: 'rtl' })
  const { textContent } = StyleSheet.getSheet()
  expect(textContent).toContain(`.${ltr}{margin-left:17px;}`)
  expect(textContent).toContain(`.${rtl}{margin-right:17px;}`)
  expect(StyleSheet(root)).toEqual([ltr, null])
})
