import { describe, expect, test } from 'bun:test'

import {
  applyMask,
  createStrengthenMask,
  createTheme,
  createV5Theme,
  createWeakenMask,
  subtleChildrenThemes,
} from '@thestralui/themes/v5-builder'

const lightPalette = [
  '#ffffff',
  '#f8f8f8',
  '#eeeeee',
  '#dddddd',
  '#cccccc',
  '#bbbbbb',
  '#999999',
  '#777777',
  '#555555',
  '#333333',
  '#222222',
  '#111111',
]

const darkPalette = [...lightPalette].reverse()
const accentLight = Object.fromEntries(
  darkPalette.map((color, index) => [`accent${index + 1}`, color])
)
const accentDark = Object.fromEntries(
  lightPalette.map((color, index) => [`accent${index + 1}`, color])
)

describe('@thestralui/themes/v5-builder', () => {
  test('generates customized v5 themes through the public package API', () => {
    const themes = createV5Theme({
      lightPalette,
      darkPalette,
      accent: {
        light: accentLight,
        dark: accentDark,
      },
      childrenThemes: subtleChildrenThemes,
    })

    expect(Object.keys(themes)).toEqual(
      expect.arrayContaining([
        'light',
        'dark',
        'light_accent',
        'dark_accent',
        'light_blue',
        'dark_yellow',
      ])
    )
    expect(themes.light).toEqual(
      expect.objectContaining({
        color1: expect.any(String),
        color12: expect.any(String),
        accent1: expect.any(String),
        accent12: expect.any(String),
      })
    )
    expect(themes.light.yellow1).toBe(subtleChildrenThemes.yellow.light.yellow1)
    expect(themes.dark.blue12).toBe(subtleChildrenThemes.blue.dark.blue12)
  })
})

test('theme masks move palette positions from either end', () => {
  const palette = ['0', '1', '2', '3', '-3', '-2', '-1', '-0']
  const template = { bg: 1, fg: -1 }

  const strongerMask = createStrengthenMask()
  const weakerMask = createWeakenMask()

  const theme = createTheme(palette, template)
  expect(theme.bg).toBe('1')
  expect(theme.fg).toBe('-1')

  const str = applyMask(theme, strongerMask)
  expect(str.bg).toBe('0')
  expect(str.fg).toBe('-0')

  const weak = applyMask(theme, weakerMask)
  expect(weak.bg).toBe('2')
  expect(weak.fg).toBe('-2')

  const weak2 = applyMask(theme, weakerMask, { strength: 2 })
  expect(weak2.bg).toBe('3')
  expect(weak2.fg).toBe('-3')
})

test('two builders can share a theme name and values without sharing mask palettes', () => {
  const first = createTheme(['red', 'blue'], { bg: 0 }, undefined, 'light')
  const second = createTheme(['red', 'green'], { bg: 0 }, undefined, 'light')
  expect(Object.keys(first)).toEqual(['bg'])
  expect(applyMask(first, createWeakenMask(), {}, 'light').bg).toBe('blue')
  expect(applyMask(second, createWeakenMask(), {}, 'light').bg).toBe('green')
})
