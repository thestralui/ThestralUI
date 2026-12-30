import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from 'vitest'

test('umbrella package ships the native, browser and legacy compatibility targets', () => {
  const root = resolve(__dirname, '../../packages/thestralui')
  const entry = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).exports[
    './react-native-web'
  ]
  expect(entry).toBeDefined()
  for (const path of [
    entry.types,
    entry['react-native'].default,
    entry['react-native'].types,
    entry.import,
    entry.require,
  ]) {
    expect(existsSync(resolve(root, path)), path).toBe(true)
  }
  expect(entry.browser).toBe(entry.import)
  expect(entry.default).toBe(entry.import)
  expect(entry['react-native'].default).not.toBe(entry.browser)
})
