import { expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { writeFixtureLock } from './packaging-fixture'
import { proveGateRejection, runFixtureGate } from './self-test'

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'pkg-integrity-pack-test-'))
  const write = (path: string, contents: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), contents)
  }
  write(
    'package.json',
    JSON.stringify({
      name: 'test-root',
      private: true,
      workspaces: ['packages/content/*', 'devtools/*'],
    })
  )
  write(
    'packages/content/widget/package.json',
    JSON.stringify({
      name: 'test-widget',
      version: '1.0.0',
      files: ['dist'],
      main: 'dist/index.js',
    })
  )
  write(
    'devtools/package-build/package.json',
    JSON.stringify({
      name: 'test-builder',
      version: '1.0.0',
      main: 'thestralui-build-workspace.js',
    })
  )
  const builder = 'devtools/package-build/thestralui-build-workspace.js'
  const build = (content: string) =>
    write(
      builder,
      `const fs=require('node:fs'); fs.mkdirSync('packages/content/widget/dist',{recursive:true}); fs.writeFileSync('packages/content/widget/dist/index.js', ${content})`
    )
  build('"same bytes"')
  writeFixtureLock(root)
  const implementation = JSON.stringify(join(import.meta.dir, 'packaging-artifacts.ts'))
  const setup = JSON.stringify(join(import.meta.dir, 'packaging-fixture.ts'))
  write(
    'ci/probes/packaging.gate.ts',
    `
    import { buildArtifacts } from ${implementation}
    import { linkFixtureWorkspaces } from ${setup}
    export default { name: 'packaging', description: 'packed artifact fixtures', run() {
      return buildArtifacts(process.cwd(), process.cwd() + '/archives', linkFixtureWorkspaces)
    }}
  `
  )
  return { root, write, build }
}

test('independent clean builds reject run-specific bytes and record the build inputs', () => {
  const { root, build, write } = fixture()
  try {
    write('packages/content/widget/dist/stale.js', 'old output')
    const good = runFixtureGate(root, ['packaging'])
    expect(good.status, good.output).toBe(0)
    const record = JSON.parse(
      readFileSync(join(root, 'archives/provenance.json'), 'utf8')
    )
    expect(record.lockSha256).toMatch(/^[a-f0-9]{64}$/)
    expect(record.sourceSha256).toMatch(/^[a-f0-9]{64}$/)
    expect(record.packages).toHaveLength(2)
    const list = execFileSync(
      'tar',
      ['-tzf', join(root, 'archives/thestralui-test-widget-1.0.0.tgz')],
      { encoding: 'utf8' }
    )
    expect(list).not.toContain('stale.js')
    build('process.cwd()')
    const bad = runFixtureGate(root, ['packaging'])
    expect(bad.status, bad.output).toBe(1)
    expect(bad.output).toContain('[reproducible-pack]')
    proveGateRejection('packaging', good, bad, /\[reproducible-pack\]/)
    const updated = JSON.parse(
      readFileSync(join(root, 'archives/provenance.json'), 'utf8')
    )
    expect(updated.sourceSha256).not.toBe(record.sourceSha256)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}, 60_000)

test('rejects missing manifest targets and workspaces exposing only metadata', () => {
  const { root, write } = fixture()
  try {
    write(
      'packages/content/widget/package.json',
      JSON.stringify({
        name: 'test-widget',
        version: '1.0.0',
        files: ['dist'],
        exports: {
          './package.json': './package.json',
          './feature/*': {
            import: ['./dist/feature/*.mjs'],
            require: './dist/feature/*.cjs',
            default: null,
          },
        },
        main: 'dist/missing.cjs',
        module: 'dist/missing.mjs',
        types: 'dist/missing.d.ts',
        'react-native': 'dist/missing.native.js',
        bin: { widget: 'bin/cli.js' },
      })
    )
    write('packages/content/widget/dist/feature/ignored.mjs', '// stale build output')
    write(
      'packages/content/empty/package.json',
      JSON.stringify({
        name: 'test-empty',
        version: '1.0.0',
        exports: { './package.json': './package.json' },
      })
    )
    write(
      'packages/content/uneven/package.json',
      JSON.stringify({
        name: 'test-uneven',
        version: '1.0.0',
        main: './legacy',
        module: './inner',
        exports: {
          './feature/*': { import: './published/*.mjs', require: './published/*.cjs' },
          './feature/private-*': null,
          './feature/only': './published/only.mjs',
        },
      })
    )
    write('packages/content/uneven/legacy/helper.js', '')
    write(
      'packages/content/uneven/inner/package.json',
      JSON.stringify({ main: './entry.js' })
    )
    write('packages/content/uneven/inner/entry.js', '')
    for (const file of ['a.mjs', 'b.cjs', 'only.mjs', 'private-hidden.mjs'])
      write('packages/content/uneven/published/' + file, '')
    writeFixtureLock(root)
    const bad = runFixtureGate(root, ['packaging'])
    expect(bad.status, bad.output).toBe(1)
    for (const target of [
      'feature/*.mjs',
      'feature/*.cjs',
      'missing.cjs',
      'missing.mjs',
      'missing.d.ts',
      'missing.native.js',
      'bin/cli.js',
      '[packed-entry] @thestralui/test-empty',
    ])
      expect(bad.output).toContain(target)
    expect(bad.output).toContain('main -> ./legacy')
    expect(bad.output).toContain('(./feature/a) -> published/a.cjs')
    expect(bad.output).toContain('(./feature/b) -> published/b.mjs')
    expect(bad.output).not.toContain('module -> ./inner')
    expect(bad.output).not.toContain('only.cjs')
    expect(bad.output).not.toContain('private-hidden.cjs')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}, 60_000)

test('the RN web compatibility export conditions resolve to built files', () => {
  const packageDir = 'packages/platforms/web'
  const manifest = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8'))
  for (const [pattern, item] of [
    ['./*', 'rendering/dom/modules/requestIdleCallback/index'],
    ['./*', 'rendering/View/index'],
  ]) {
    for (const condition of ['browser', 'module', 'import', 'require']) {
      const target = manifest.exports[pattern][condition].replace('*', item)
      expect(existsSync(join(packageDir, target)), condition + ' -> ' + target).toBe(true)
    }
  }
  expect(
    JSON.parse(
      readFileSync(
        'devtools/package-build/__tests__/fixtures/platform-package/package.json',
        'utf8'
      )
    ).private
  ).toBe(true)
})
