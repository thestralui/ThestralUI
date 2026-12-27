// @vitest-environment node
import { createSheet, StyleSheet } from '@thestralui/react-native-web-internals'
import { expect, test } from 'vitest'

test('getSheet returns the shared server stylesheet and create leaves it unchanged', () => {
  const initial = StyleSheet.getSheet()
  expect(initial.id).toBe('react-native-stylesheet')
  expect(initial.textContent).toContain('body{margin:0;}')
  const root = { width: 137 }
  const input = { root }
  const styles = StyleSheet.create(input)
  expect(styles).toBe(input)
  expect(styles.root).toBe(root)
  expect(Object.isFrozen(root)).toBe(false)
  expect(StyleSheet(styles.root)).toEqual(['', { width: '137px' }])
  expect(StyleSheet.getSheet()).toEqual(initial)
  expect(StyleSheet.flatten(styles.root)).toEqual({ width: 137 })

  const rule = '.shared{width:137px;}'
  createSheet().insert(rule, 2)
  expect(StyleSheet.getSheet().textContent).toContain(rule)
})

test('compose preserves style identity and the boundary between compiled and inline styles', () => {
  const compiled = { $$css: true, width: 'wide', height: 'tall' }
  const dynamic = [{ width: 12 }]
  expect(StyleSheet.compose(compiled, undefined)).toBe(compiled)
  expect(StyleSheet.compose(null, dynamic)).toBe(dynamic)
  const combined = StyleSheet.compose(compiled, dynamic)
  expect(combined).toStrictEqual([compiled, dynamic])
  expect(StyleSheet(combined)).toStrictEqual(['tall', { width: '12px' }])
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

test('created logical styles resolve inline for the requested writing direction', () => {
  const { root } = StyleSheet.create({ root: { marginStart: 17 } })
  expect(StyleSheet(root)).toEqual(['', { marginLeft: '17px' }])
  expect(StyleSheet(root, { writingDirection: 'rtl' })).toEqual([
    '',
    { marginRight: '17px' },
  ])
  expect(StyleSheet(root)).toEqual(['', { marginLeft: '17px' }])
})
