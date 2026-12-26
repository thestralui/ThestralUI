import { expect, test } from 'bun:test'
import { readdirSync } from 'node:fs'
import { skins, resolveSkinTokens } from '../scripts/registry'

test('every registry skin has one manifest and a nonempty description', () => {
  const source = readdirSync(new URL('../src/components/', import.meta.url))
  const components = source
    .filter((file) => file.endsWith('.tsx') && file !== 'index.tsx')
    .map((file) => file.slice(0, -4))
  expect(Object.keys(skins).sort()).toEqual(components.sort())
  for (const [name, skin] of Object.entries(skins)) {
    expect(skin.description.trim(), name).not.toBe('')
    for (const list of [skin.categories, skin.tokens, skin.themes, skin.native]) {
      if (list) {
        expect(
          list.every((item) => item.length && item.trim() === item),
          name
        ).toBe(true)
        expect(new Set(list).size, name).toBe(list.length)
      }
    }
  }
})

test('the gallery config supplies every skin token in both schemes', () => {
  for (const scheme of ['light', 'dark'] as const) {
    const resolved = resolveSkinTokens(scheme)
    for (const [name, skin] of Object.entries(skins)) {
      for (const token of skin.tokens ?? []) {
        expect(
          resolved[name][token],
          `${name} requires ${token} in ${scheme}`
        ).toBeDefined()
      }
    }
  }
})
