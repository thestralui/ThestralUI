import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { skins, resolveSkinTokens } from '../../../devtools/registry/tokens'

test('every registry skin has one manifest and a nonempty description', () => {
  const pkg = JSON.parse(
    readFileSync(new URL('../package.json', import.meta.url), 'utf8')
  )
  const components = Object.values<string | { types?: string }>(pkg.exports).flatMap(
    (entry) => {
      const declaration =
        typeof entry === 'string' ? entry.replace(/\.js$/, '.d.ts') : entry.types
      const name = declaration?.match(/^\.\/types\/entries\/([a-z-]+)\.d\.ts$/)?.[1]
      if (!name || name === 'index' || name === 'styling') return []
      const source = readFileSync(
        new URL(`../src/entries/${name}.ts`, import.meta.url),
        'utf8'
      )
      return /from ['"][^'"]+\.skin['"]/.test(source) ? [name] : []
    }
  )
  expect(components).toHaveLength(22)
  const routes = Object.keys(skins).map((name) =>
    name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
  )
  expect(routes.sort()).toEqual(components.sort())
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
