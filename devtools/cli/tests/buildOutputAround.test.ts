import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { build } from '../src/build'
import { getOptions } from '../src/utils'

vi.mock('@thestralui/compiler', () => ({
  loadThestralUIBuildConfigSync: () => ({}),
}))

vi.mock(
  '@thestralui/compiler/node/precompile',
  () => import('../../compiler/src/node/precompile')
)
vi.mock('../../compiler/src/static', () => ({
  loadThestralUI: () => ({}),
  createTsconfigPathsMatcher: () => undefined,
  compilerProjectStamp: () => 'fixture',
  CompilerFrontend: class {
    compile() {
      return {
        output: { changed: true, code: 'export default "compiled"' },
        plan: {
          css: '._p-1{padding:1px}',
          stats: { lowered: 1, flattened: 1, styled: 0, found: 1, bailed: 0 },
        },
      }
    }
  },
}))

const source = 'export const App = () => <View padding={1} />\n'
const defaults = getOptions()
let dir: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'thestralui-output-around-'))
})

afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

it.each(['tsx', 'jsx'])('writes web output beside the .%s source', async (ext) => {
  const sourcePath = join(dir, 'App.' + ext)
  await writeFile(sourcePath, source)
  await build({ ...(await defaults), target: 'web', dir, outputAround: true })
  expect(await readFile(sourcePath, 'utf8')).toBe(source)
  expect(await readFile(join(dir, 'App.web.' + ext), 'utf8')).toBe(
    'import "./_App.css"\nexport default "compiled"'
  )
  expect(await readFile(join(dir, '_App.css'), 'utf8')).toBe('._p-1{padding:1px}')
})

it.each(['.', 'App.tsx'])(
  'protects existing web overrides when scanning %s',
  async (input) => {
    const webPath = join(dir, 'App.web.tsx')
    const sourcePath = join(dir, 'App.tsx')
    const authoredOverride = '// handwritten web override\n' + source
    await writeFile(sourcePath, source)
    await writeFile(webPath, authoredOverride)
    await expect(
      build({
        ...(await defaults),
        dir: join(dir, input),
        target: 'web',
        outputAround: true,
      })
    ).rejects.toThrow(/App\.web\.tsx/)
    expect(await readFile(webPath, 'utf8')).toBe(authoredOverride)
    expect(await readFile(sourcePath, 'utf8')).toBe(source)
  }
)

it('cleans up generated web output after a wrapped command', async () => {
  const sourcePath = join(dir, 'App.tsx')
  await writeFile(sourcePath, source)
  await build({
    ...(await defaults),
    dir: sourcePath,
    target: 'web',
    outputAround: true,
    runCommand: [
      'bun',
      '-e',
      'require("node:fs").accessSync(process.argv[1])',
      join(dir, 'App.web.tsx'),
    ],
  })
  expect(await readdir(dir)).toEqual(['App.tsx'])
  expect(await readFile(sourcePath, 'utf8')).toBe(source)
})
