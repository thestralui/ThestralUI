import { test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { assertViolation } from './fixture'

test('VirtualizedList consumes its context without importing the list back', async () => {
  const pkg = 'packages/platforms/web'
  const dir = pkg + '/src/react-native-compat/vendor/react-native/VirtualizedList'
  const files: Record<string, string> = {
    [pkg + '/package.json']: '{"name":"@thestralui/web"}',
  }
  for (const name of [
    'index.jsx',
    'VirtualizedListContext.jsx',
    'VirtualizedListCellRenderer.jsx',
  ]) {
    const path = dir + '/' + name
    files[path] = readFileSync(join(import.meta.dir, '../../..', path), 'utf8')
  }
  const context = dir + '/VirtualizedListContext.jsx'
  await assertViolation(
    'S-16',
    files,
    { [context]: files[context] + "\nimport '../VirtualizedList'\n" },
    /VirtualizedListContext\.jsx .*runtime cycle/
  )
})

test('S-16 distinguishes explicit type imports from cross-package runtime cycles', async () => {
  const a = 'packages/content/a/src/index.ts'
  const b = 'packages/content/b/src/internal/b.ts'
  await assertViolation(
    'S-16',
    {
      'packages/content/a/package.json': '{"name":"@thestralui/a"}',
      'packages/content/b/package.json':
        '{"name":"@thestralui/b","exports":{"./b":{"import":"./dist/esm/internal/b.mjs"}}}',
      [a]: "export type A = number; export { b } from '@thestralui/b/b'",
      [b]: "import { type A } from '@thestralui/a'; export const b: A = 1",
    },
    {
      [b]: "export const b = 1; void import('@thestralui/a')",
    },
    /runtime cycle.*internal\/b\.ts/
  )
})

test('S-16 follows compiler path aliases and CommonJS export conditions', async () => {
  const a = 'packages/content/a'
  const b = 'packages/content/b'
  await assertViolation(
    'S-16',
    {
      [a + '/package.json']: '{"name":"a"}',
      [b + '/package.json']:
        '{"name":"b","exports":{"./adapter":{"import":"./src/esm.ts","require":"./src/cjs.ts"}}}',
      [a + '/tsconfig.json']: '{"compilerOptions":{"paths":{"~/*":["./src/*"]}}}',
      [a + '/src/index.ts']: "import '~/nested/adapter'",
      [a + '/src/nested/adapter.ts']: "require('b/adapter')",
      [b + '/src/esm.ts']: 'export const value = 1',
      [b + '/src/cjs.ts']: 'exports.value = 1',
    },
    { [b + '/src/cjs.ts']: "require('a')" },
    /cjs\.ts .*runtime cycle/
  )
})

test('S-16 resolves renderer variants independently', async () => {
  const dir = 'packages/content/example'
  await assertViolation(
    'S-16',
    {
      [dir + '/package.json']: '{"name":"example"}',
      [dir + '/src/index.ts']: "export { value } from './value'",
      [dir + '/src/value.ts']: 'export const value = 1',
      [dir + '/src/value.native.ts']: 'export const value = 2',
    },
    {
      [dir + '/src/value.native.ts']: "export { value } from './index'",
    },
    /runtime cycle \(ios, android\).*value\.native\.ts/
  )
})
