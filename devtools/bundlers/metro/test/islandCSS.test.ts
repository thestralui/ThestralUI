import {
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'

import { createMetroZeroController, islandFragmentPath } from '../src/zeroRuntime'
import { applyMetroZeroRuntime } from '../src/zeroSerializer'

test('island CSS follows the serialized dependencies and prelude in module order', async () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'metro-island-css-')))
  try {
    const entry = join(root, 'Panel.tsx')
    const prelude = join(root, 'prelude.ts')
    const shared = join(root, 'shared.ts')
    const alias = join(root, 'shared-alias.ts')
    const unused = join(root, 'unused.ts')
    for (const file of [entry, prelude, shared, unused]) writeFileSync(file, '')
    symlinkSync(shared, alias)

    const zero = createMetroZeroController(
      {
        outputCSS: './styles.css',
        experimental: { zeroRuntime: { islands: ['Panel.tsx'] } },
      },
      root,
      'Panel',
      'public'
    )!
    zero.artifact.setZeroModuleCSS(unused, '.unused{color:blue}')
    zero.artifact.setZeroModuleCSS(shared, '.shared{color:green}')
    zero.artifact.setZeroModuleCSS(prelude, '.prelude{color:red}')
    zero.artifact.setZeroModuleCSS(entry, '.panel{display:flex}')
    const config = {
      serializer: { customSerializer: async (..._args: unknown[]) => 'bundle' },
    }
    applyMetroZeroRuntime(config, zero)

    const serialize = async (files: string[]) => {
      const graph = { dependencies: new Map(files.map((file) => [file, {}])) }
      await config.serializer.customSerializer(entry, [{ path: prelude }], graph, {})
      return readFileSync(islandFragmentPath(zero.resolved.outDir, 'Panel'), 'utf8')
    }
    expect(await serialize([alias, entry, shared])).toBe(
      '.panel{display:flex}.prelude{color:red}.shared{color:green}'
    )
    expect(await serialize([unused, entry])).toBe(
      '.panel{display:flex}.prelude{color:red}.unused{color:blue}'
    )
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
