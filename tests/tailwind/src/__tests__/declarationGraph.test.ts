import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { describe, expect, test } from 'vitest'

const require = createRequire(import.meta.url)
const packageDirectory = new URL('../..', import.meta.url).pathname

function listDeclarationFiles(entry: string) {
  const typescriptPackagePath = require.resolve('typescript/package.json')
  const typescriptPackage = require(typescriptPackagePath)

  return execFileSync(
    process.execPath,
    [
      resolve(dirname(typescriptPackagePath), typescriptPackage.bin.tsc),
      entry,
      '--ignoreConfig',
      '--noEmit',
      '--skipLibCheck',
      '--jsx',
      'react-jsx',
      '--moduleResolution',
      'bundler',
      '--module',
      'esnext',
      '--target',
      'es2020',
      '--listFiles',
    ],
    {
      cwd: packageDirectory,
      encoding: 'utf8',
    }
  )
    .split(/\r?\n/)
    .map((file) => file.replaceAll('\\', '/'))
}

describe('the shipped tailwind declaration graph', () => {
  test('stays on the private frontend seam', () => {
    const files = listDeclarationFiles(
      '../../packages/thestralui/types/entries/tailwind.d.ts'
    )

    expect(
      files.some((file) => file.endsWith('/thestralui/types/setup/internal-runtime.d.ts'))
    ).toBe(true)
    expect(
      files.some((file) =>
        file.endsWith('/thestralui/types/setup/styling/internal-runtime.d.ts')
      )
    ).toBe(true)

    const regularFrontendDeclarations = files.filter((file) =>
      [
        '/ui/types/styling/types.d.ts',
        '/ui/types/styling/styled.d.ts',
        '/ui/types/styling/views/View.d.ts',
        '/ui/types/styling/views/Text.d.ts',
      ].some((suffix) => file.endsWith(suffix))
    )

    expect(regularFrontendDeclarations).toEqual([])
  })

  test('is unreachable from the regular core type entry', () => {
    const files = listDeclarationFiles(
      '../../packages/thestralui/types/entries/styling.d.ts'
    )

    expect(
      files.some((file) => file.endsWith('/thestralui/types/setup/runtime.d.ts'))
    ).toBe(true)
    expect(
      files.filter((file) => file.includes('/integrations/styling/tailwind/'))
    ).toEqual([])
  })
})
