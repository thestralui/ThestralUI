import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from 'vitest'

test('umbrella package ships the native, browser and legacy compatibility targets', () => {
  const root = resolve(__dirname, '../../ui/thestralui')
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
  for (const extension of ['.js', '.native.js', '.cjs', '.native.cjs']) {
    const file = readFileSync(resolve(root, 'react-native-web/index' + extension), 'utf8')
    const target = file.match(/require\('(.+?)'\)/)?.[1]
    expect(target).toBeTruthy()
    expect(existsSync(resolve(root, 'react-native-web', target!))).toBe(true)
  }
})
