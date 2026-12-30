import { execFileSync } from 'node:child_process'
import { describe, expect, test } from 'vitest'

// Entry evaluation must leave renderer hooks alone. Explicit setup must bind
// the same runtime that the Tailwind frontend uses in each module format.
const packageDirectory = new URL('../..', import.meta.url).pathname
const artifacts = new URL('../../../../packages/thestralui/', import.meta.url)
const expectedHooks = ['getBaseViews', 'setElementProps', 'usePropsTransform']

function inspect(format: 'module' | 'commonjs' | 'bun', direct = false) {
  const esm = format !== 'commonjs'
  const resolve = (name: string) =>
    new URL(
      name === 'tailwind' ? 'types/entries/tailwind.js' : 'dist/esm/entries/styling.mjs',
      artifacts
    )
  const specifier = (name: string) =>
    JSON.stringify(
      direct ? (esm ? resolve(name).href : resolve(name).pathname) : 'thestralui/' + name
    )
  const load = esm ? 'await import' : 'require'
  const resolver =
    format === 'bun'
      ? '(id => Bun.resolveSync(id, process.cwd()))'
      : esm
        ? 'import.meta.resolve'
        : 'require.resolve'
  const source = `
    const frontend = ${load}(${specifier('tailwind')})
    const runtime = ${load}(${specifier('styling')})
    const before = Object.keys(runtime.hooks)
    const { defaultConfig } = ${load}('thestralui/presets/v6')
    runtime.createThestralUI(defaultConfig)
    console.log(JSON.stringify({
      frontend: ${resolver}('thestralui/tailwind'),
      runtime: ${resolver}('thestralui/styling'),
      view: !!frontend.View.staticConfig,
      styled: typeof frontend.styled,
      before,
      hooks: Object.keys(runtime.hooks).sort()
    }))`
  const command = format === 'bun' ? 'bun' : process.execPath
  const args = [...(format === 'bun' ? [] : ['--input-type=' + format]), '-e', source]
  const installed = execFileSync(command, args, {
    cwd: packageDirectory,
    encoding: 'utf8',
  })
  const file = (name: string) =>
    format === 'module' ? resolve(name).href : resolve(name).pathname
  expect(JSON.parse(installed)).toEqual({
    frontend: file('tailwind'),
    runtime: file('styling'),
    view: true,
    styled: 'function',
    before: [],
    hooks: expectedHooks,
  })
}

describe('the built Tailwind entry shares explicit platform setup', () => {
  test('Bun resolves the published Tailwind and styling entries', () => inspect('bun'))
  test('the ESM artifact an import resolves', () => inspect('module'))
  test('the CJS artifact a require resolves', () => inspect('commonjs'))
  test('the direct ESM build runs the same artifact', () => inspect('module', true))
  test('the direct CJS build runs the same artifact', () => inspect('commonjs', true))
})
