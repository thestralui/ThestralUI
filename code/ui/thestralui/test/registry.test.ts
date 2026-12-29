import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { skins, resolveSkinTokens } from '../../../../devtools/registry/tokens'

test('every registry skin has one manifest and a nonempty description', () => {
  const pkg = JSON.parse(
    readFileSync(new URL('../package.json', import.meta.url), 'utf8')
  )
  const components = Object.values<{ types?: string }>(pkg.exports)
    .map((entry) => entry.types?.match(/^\.\/types\/components\/(.+)\.d\.ts$/)?.[1])
    .filter((name) => name !== undefined)
  expect(components).toHaveLength(22)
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
