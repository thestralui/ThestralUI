import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const {
  rendererTargets,
  verifyBundle,
} = require('../../../../tests/consumers/native/app/metro.cjs')

test('rejects a Metro bundle that falls back to a web renderer', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'thestralui-native-renderer-'))
  try {
    const dir = join(cwd, 'node_modules/example')
    await mkdir(dir, { recursive: true })
    await writeFile(
      join(dir, 'package.json'),
      JSON.stringify({
        exports: {
          '.': { 'react-native': './native.js', default: './web.js' },
          './field': './field.js',
          './modal': { default: './modal.js' },
          './style': './style.css',
          './types': { types: './index.d.ts' },
        },
      })
    )
    const targets = rendererTargets(cwd, ['example'])
    const map = join(cwd, 'ios.map')
    const inspect = async () =>
      verifyBundle(cwd, targets, JSON.parse(await readFile(map, 'utf8')))
    const sources = ['native', 'field', 'modal'].map(
      (name) => 'node_modules/example/' + name + '.js'
    )
    await writeFile(map, JSON.stringify({ sections: [{ map: { sources } }] }))
    await inspect()
    for (const [index, specifier] of [
      'example',
      'example/field',
      'example/modal',
    ].entries()) {
      const seeded = sources.with(index, 'node_modules/example/web.js')
      await writeFile(map, JSON.stringify({ sources: seeded }))
      await expect(inspect()).rejects.toThrow('Metro bundle missing ' + specifier + ' at')
    }
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
})
