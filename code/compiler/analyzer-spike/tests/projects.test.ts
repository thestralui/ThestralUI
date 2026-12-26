import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { resolutionKey } from '@thestralui/compiler-core'
import { loadFixtureProject, loadHostFixtureProject } from '../src/fixture'
import { createGeneratedProject, hostResolvedProjectFromInput } from '../src/project'

test('the evidence entry supplies the fixture sources and host-resolved edges', async () => {
  const input = await loadFixtureProject()
  const host = await loadHostFixtureProject()
  assert.equal(input.files.size, 15)
  assert.equal(host.modules.length, input.files.size)
  assert.equal(
    input.resolutions.get(resolutionKey('/src/config.ts', '#tokens')),
    '/src/token-barrel.ts'
  )
  const compiled = host.modules.find(({ id }) => id === '/src/App.compiled.ts')
  assert.ok(compiled)
  assert.equal(compiled.source, input.files.get(compiled.id))
  assert.deepEqual(compiled.imports, [
    { specifier: './config', resolvedId: '/src/config.ts' },
    { specifier: '@fixture/ui', resolvedId: '/packages/ui/src/index.ts' },
    {
      specifier: 'react/jsx-runtime',
      resolvedId: '/external/react-jsx-runtime.mjs',
      external: true,
    },
  ])
})

test('generated worker graphs retain two independent branches', () => {
  const { modules } = hostResolvedProjectFromInput(createGeneratedProject(6))
  assert.deepEqual(
    modules.map(({ id, imports }) => [
      id,
      ...imports.map(({ resolvedId }) => resolvedId),
    ]),
    [
      ['/generated/module-0.ts'],
      ['/generated/module-3.ts'],
      ['/generated/module-1.ts', '/generated/module-0.ts'],
      ['/generated/module-2.ts', '/generated/module-0.ts'],
      ['/generated/module-4.ts', '/generated/module-3.ts'],
      ['/generated/module-5.ts', '/generated/module-3.ts'],
    ]
  )
  assert.throws(() => createGeneratedProject(5), /even number/)
})

test('a standalone timing worker measures invalidation without reading the example', () => {
  const runner = fileURLToPath(new URL('../src/harness/run.ts', import.meta.url))
  const child = spawnSync(
    process.execPath,
    ['--expose-gc', runner, '--worker', 'timing', 'yuku'],
    {
      encoding: 'utf8',
    }
  )
  assert.equal(child.status, 0, child.stderr)
  const line = child.stdout
    .split('\n')
    .find((line) => line.startsWith('THESTRALUI_E1_RESULT='))
  assert.ok(line)
  const result = JSON.parse(line.slice('THESTRALUI_E1_RESULT='.length))
  assert.equal(result.affectedModuleCount, 500)
  assert.equal(result.unaffectedReparseCount, 0)
  assert.equal(result.gates.exactInvalidation, true)
})
