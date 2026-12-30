import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, readFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { expect, onTestFinished, test } from 'vitest'

import { discoverWorkspaces } from '../../../../repo/build/workspaces'
import { createTestWorkspace } from '../../../../repo/ci/lib/test-workspace'

const repo = resolve(import.meta.dirname, '../../../..')

test('Node evaluates a packed native config without installed native peers', () => {
  const { root, dispose } = createTestWorkspace('packed-native-config-')
  onTestFinished(dispose)
  const workspaces = new Map(discoverWorkspaces(repo).map((pkg) => [pkg.name, pkg]))
  const modules = join(root, 'node_modules')
  const packages: string[] = []
  const seen = new Set<string>()

  // Install only the runtime closure and React's browser pair. A link back to
  // the repository would make native peers available through Node's search path.
  function collect(name: string) {
    if (seen.has(name)) return
    seen.add(name)
    const pkg = workspaces.get(name)
    const dir = pkg?.root ?? join(repo, 'node_modules', name)
    const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
    if (pkg) {
      expect(pkg.lane, name).toBe('regular')
      packages.push(dir)
    } else {
      cpSync(dir, join(modules, name), {
        recursive: true,
        dereference: true,
        filter: (file) => basename(file) !== 'node_modules',
      })
    }
    for (const dependency of Object.keys(manifest.dependencies ?? {})) collect(dependency)
  }
  collect('thestralui')
  collect('react')
  collect('react-dom')
  const packed: { name: string; filename: string }[] = JSON.parse(
    execFileSync(
      'npm',
      ['pack', '--offline', '--ignore-scripts', '--json', ...packages],
      {
        cwd: root,
        encoding: 'utf8',
        maxBuffer: 32 * 1024 * 1024,
      }
    )
  )
  expect(packed).toHaveLength(packages.length)
  for (const { name, filename } of packed) {
    const dir = join(modules, name)
    mkdirSync(dir, { recursive: true })
    execFileSync('tar', ['-xzf', join(root, filename), '--strip-components=1', '-C', dir])
  }
  cpSync(join(repo, 'tests/packed-consumers/native/config.mjs'), join(root, 'config.mjs'))
  const output = execFileSync(
    process.execPath,
    ['--conditions=thestralui-compiler', 'config.mjs'],
    {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, NODE_PATH: '', THESTRALUI_TARGET: 'native' },
    }
  )
  expect(output).toContain('packed native config evaluated')
})
