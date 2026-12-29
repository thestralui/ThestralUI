import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

const root = resolve(__dirname, '../../packages/thestralui')
const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
const require = createRequire(import.meta.url)
const entries = Object.keys(manifest.exports).map((key) => ({
  name: manifest.name + key.slice(1),
  entry: manifest.exports[key],
}))

// Resolve from a consumer directory. Node picks conditions in manifest order, so
// checking only that each target exists would miss shadowed native/compiler maps.
function resolveEntries(condition?: string): Array<string | null> {
  const code = `
    console.log(JSON.stringify(process.argv.slice(1).map(name => {
      try {
        return import.meta.resolve(name)
      } catch (error) {
        if (name === 'thestralui/reset.css' && error.code === 'ERR_PACKAGE_PATH_NOT_EXPORTED') return null
        throw error
      }
    })))
  `
  const result = execFileSync(
    process.execPath,
    [
      '--input-type=module',
      ...(condition ? ['--conditions=' + condition] : []),
      '--eval',
      code,
      ...entries.map(({ name }) => name),
    ],
    { cwd: __dirname, encoding: 'utf8' }
  )
  return JSON.parse(result).map((url: string | null) =>
    url === null ? null : fileURLToPath(url)
  )
}

const native = resolveEntries('react-native')
const browser = resolveEntries('browser')
const compiler = resolveEntries('thestralui-compiler')
const standard = resolveEntries()

test.each(entries.map((entry, index) => ({ ...entry, index })))(
  'published entry $name resolves its declared targets',
  ({ entry, name, index }) => {
    const target = (path: string) => realpathSync(resolve(root, path))
    if (typeof entry === 'string') {
      expect(require.resolve(name)).toBe(target(entry))
      expect([native[index], browser[index], compiler[index], standard[index]]).toEqual(
        Array(4).fill(target(entry))
      )
      return
    }
    const mobile = entry['react-native']
    expect(existsSync(resolve(root, entry.types))).toBe(true)
    if (name === 'thestralui/reset.css') {
      expect(mobile).toBeNull()
      expect(native[index]).toBeNull()
      expect(require.resolve(name)).toBe(target('./reset.css'))
      expect([browser[index], compiler[index], standard[index]]).toEqual(
        Array(3).fill(target('./reset.css'))
      )
      return
    }
    if (typeof mobile !== 'string')
      expect(existsSync(resolve(root, mobile.types))).toBe(true)
    expect(require.resolve(name)).toBe(target(entry.require))
    expect(native[index]).toBe(target(mobile.default ?? mobile))
    expect(browser[index]).toBe(target(entry.browser))
    expect(compiler[index]).toBe(
      target(entry['thestralui-compiler']?.import ?? entry.import)
    )
    expect(standard[index]).toBe(target(entry.import))
    expect(target(entry.module)).toBe(target(entry.browser))
    expect(target(entry.default)).toBe(target(entry.import))
  }
)
