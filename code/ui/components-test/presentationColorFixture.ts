import { expect } from 'vitest'

// jsdom exposes the custom property and the theme's color alias separately.
function color(element: Element, property: 'background-color' | 'color') {
  const paint = getComputedStyle(element).getPropertyValue(property).trim()
  const token = /^var\((--[\w-]+)\)$/.exec(paint)
  if (!token) return paint
  const scope = element.closest('.t_dark, .t_light')!
  const value = getComputedStyle(scope).getPropertyValue(token[1]).trim()
  const alias = /^var\((--[\w-]+)\)$/.exec(value)
  return alias
    ? getComputedStyle(document.documentElement).getPropertyValue(alias[1]).trim()
    : value
}

export function expectPresentationColors(action: Element, label: Element, theme: string) {
  expect(color(action, 'background-color')).toBe(theme === 'dark' ? '#000' : '#fff')
  expect(color(label, 'color')).toBe(theme === 'dark' ? '#fff' : '#000')
}
