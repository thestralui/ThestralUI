import { expect, test, beforeEach } from 'vitest'
import { createThestralUI, getConfig } from 'thestralui/styling'
import {
  addTheme,
  mutateThemes,
  replaceTheme,
  updateTheme,
} from '@thestralui/ui/styling/theme/index'
import {
  getAuthoredThemeScheme,
  setAuthoredThemeScheme,
} from '@thestralui/ui/styling/theme/themes'
beforeEach(() => {
  createThestralUI({
    tokens: { color: { fallback: '#aac' } },
    themes: {
      light: { color: '#123', contrast: '#111' },
      light_card: { border: '#888' },
      brand: setAuthoredThemeScheme({ color: '#005' }, 'dark'),
    },
    variables: { ink: 'color', paper: { light: '#fff', dark: '#000' } },
    highContrastThemes: { light: { color: 'contrast' }, brand: { color: 'contrast' } },
  })
})
const palettes = () => getConfig().themes
test('existing and newly added high contrast variants use current parent values', () => {
  expect(palettes().light_highContrast.color?.val).toBe('#111')
  updateTheme({ name: 'light', theme: { contrast: '#222' } })
  expect(palettes().light_highContrast.color?.val).toBe('#222')
  addTheme({ name: 'light_blue', theme: { contrast: '#333' } })
  expect(palettes().light_highContrast_blue.color?.val).toBe('#333')
})
test('subthemes added after a parent edit inherit the latest source', () => {
  updateTheme({ name: 'light', theme: { fresh: '#ff0' } })
  addTheme({ name: 'light_menu', theme: { border: '#ccc' } })
  expect(palettes().light_menu.fresh?.val).toBe('#ff0')
})
test('editing an alias source re-expands configured aliases', () => {
  updateTheme({ name: 'light', theme: { color: '#ffe' } })
  expect(palettes().light.ink.val).toBe('#ffe')
})
test('shrinking one batch retires its palettes without deleting a different batch', () => {
  const change = (batch: string, names: string[]) =>
    mutateThemes({
      batch,
      insertCSS: false,
      themes: names.map((name) => ({ name, theme: { color: '#abc' } })),
    })
  change('preview', ['cyan', 'violet'])
  change('secondary', ['purple'])
  change('preview', ['violet'])
  expect(palettes()).not.toHaveProperty('cyan')
  expect(palettes()).toHaveProperty('purple')
})
test('editing a palette retains authored appearance and replacement may change it', () => {
  updateTheme({ name: 'brand', theme: { color: '#abc' } })
  expect(getAuthoredThemeScheme(palettes().brand)).toBe('dark')
  replaceTheme({
    name: 'brand',
    theme: setAuthoredThemeScheme({ color: '#ccc' }, 'light'),
  })
  expect(getAuthoredThemeScheme(palettes().brand)).toBe('light')
})
test('add and replace apply startup color tokens and derived config values', () => {
  addTheme({ name: 'ocean', theme: { color: '#ace' } })
  expect(palettes().ocean.fallback?.val).toBe('#aac')
  expect(palettes().ocean.ink?.val).toBe('#ace')
  replaceTheme({ name: 'ocean', theme: { color: '#fed' } })
  expect(palettes().ocean.ink?.val).toBe('#fed')
})
test('existing sparse children inherit edits without losing their own declarations', () => {
  updateTheme({ name: 'light', theme: { color: '#fff', border: 'red' } })
  expect(palettes().light_card.color?.val).toBe('#fff')
  expect(palettes().light_card.border.val).toBe('#888')
})
