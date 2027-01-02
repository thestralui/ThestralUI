import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { cp, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { proveGateRejection, runFixtureGate } from './self-test'
import { checkEntries, measureEntries } from './web-entries.gate'

test('S-43, P-30 and T-67 enforce exact coverage, initial measurements, export probes and the one-byte boundary', () => {
  const key = 'thestralui#View'
  const reference = {
    node: 'pinned',
    zlib: 'pinned',
    entries: { [key]: { gzip: 1000, brotli: 700, probe: 'function' } },
  }
  const observed = { ...structuredClone(reference), marginal: {}, violations: [] }
  const bytes = observed.entries[key]
  const incumbent = () => checkEntries(observed, reference, {}, reference)
  expect(incumbent().violations).toEqual([])
  bytes.gzip = 1100
  expect(incumbent().violations).toEqual([])
  expect(() => checkEntries(observed, reference, {})).toThrow(/first-packed-measurement/)
  bytes.gzip++
  expect(incumbent).toThrow(/1101 B gzip, ceiling 1100 B/)
  bytes.gzip = 1000
  bytes.probe = 'undefined'
  expect(incumbent).toThrow(/packed-export-probe/)
  expect(() => checkEntries(observed, observed, {}, reference)).toThrow(
    /packed-export-probe/
  )
  expect(() => checkEntries(observed, { ...reference, entries: {} }, {})).toThrow(
    /missing-packed-entry/
  )
  expect(() => checkEntries({ ...observed, entries: {} }, reference, {})).toThrow(
    /stale-packed-entry/
  )
})

test('S-44, S-45 and P-31 fail the gate on a retained native module and over-band packed JS plus CSS', async () => {
  const root = await mkdtemp(join(tmpdir(), 'thestralui-packed-fixture-'))
  try {
    const pkg = join(root, 'packages/thestralui/example')
    const comparisons = join(root, 'tests/perf/web')
    const fixture = join(root, 'apps/benchmarks/thestralui-bench/src')
    const base = join(root, 'previous')
    const gates = join(root, 'ci/probes')
    for (const dir of [pkg, fixture, comparisons, join(base, 'tests/perf/web'), gates])
      await mkdir(dir, { recursive: true })
    await cp('.node-version', join(root, '.node-version'))
    await symlink(join(process.cwd(), 'node_modules'), join(root, 'node_modules'), 'dir')
    await symlink(
      join(import.meta.dir, 'web-entries.gate.ts'),
      join(gates, 'web-entries.gate.ts')
    )
    await writeFile(
      join(fixture, 'baseline-styled-view.ts'),
      'globalThis.fixtureView = 1'
    )
    await writeFile(
      join(pkg, 'package.json'),
      JSON.stringify({
        name: 'example',
        version: '1.0.0',
        type: 'module',
        files: ['index.js', 'helper.native.js', 'styles.css', 'native.cjs'],
        exports: {
          '.': './index.js',
          './styles.css': './styles.css',
          './native': './native.cjs',
        },
      })
    )
    await writeFile(join(pkg, 'index.js'), 'export const Button = () => 1')
    await writeFile(
      join(pkg, 'native.cjs'),
      "exports.platform = require('react-native').Platform.OS"
    )
    await writeFile(join(pkg, 'styles.css'), '.example { color: red }')
    const env: NodeJS.ProcessEnv = { ...process.env, PERFORMANCE_BUDGETS_BASE_DIR: base }
    delete env.PERFORMANCE_BUDGETS_BASE_REF
    delete env.GITHUB_ACTIONS
    const run = () => runFixtureGate(root, ['web-entries'], env)
    const record = async () => {
      const { node, zlib, entries } = measureEntries(root)
      for (const dir of [comparisons, join(base, 'tests/perf/web')]) {
        await writeFile(
          join(dir, 'entry-size-baseline.json'),
          JSON.stringify({ node, zlib, entries })
        )
      }
      return entries
    }
    const clean = await record()
    expect(Object.keys(clean).sort()).toEqual([
      'example',
      'example#Button',
      'example/native',
      'example/native#default',
      'example/native#platform',
      'example/styles.css',
    ])
    expect(clean['example/native#platform'].probe).toBe('string')
    await writeFile(
      join(comparisons, 'size-bands.json'),
      JSON.stringify({ example: 'primitives' })
    )
    const pass = run()
    expect(pass.status, pass.output).toBe(0)

    await writeFile(join(pkg, 'helper.native.js'), 'export const Button = () => 2')
    await writeFile(join(pkg, 'index.js'), "export { Button } from './helper.native.js'")
    // Keep JS small. Only the family's exported stylesheet pushes this fixture over its band.
    const css = Array.from({ length: 128 }, (_, n) => {
      const value = createHash('sha256').update(String(n)).digest('hex')
      return `.row-${n}{--data:"${value}"}`
    }).join('\n')
    await writeFile(join(pkg, 'styles.css'), css)
    await record()
    const fail = run()
    expect(fail.status, fail.output).toBe(1)
    proveGateRejection(
      'web-entries',
      pass,
      fail,
      /default-entry-leak.*helper\.native\.js/
    )
    expect(fail.output).toMatch(/default-entry-leak.*helper\.native\.js/)
    expect(fail.output).toMatch(/family-size-band.*1024 B/)
    await writeFile(join(comparisons, 'size-bands.json'), '{}')
    expect(run().output).toMatch(/missing-size-band/)

    await writeFile(
      join(pkg, 'index.js'),
      "import './styles.css'; export const Button = 7"
    )
    const mutated = measureEntries(root)
    expect(mutated.entries['example#Button'].probe).toBe('number')
    expect(
      mutated.violations.some((v) => v.rule === 'extra-asset' && v.snippet === 'example')
    ).toBe(true)

    const editor = 'thestralui/rich-text'
    const viewer = editor + '/viewer'
    const peer = 'react-native-enriched-html'
    const sheet = 'lib/module/web/EnrichedText.css'
    const peerDir = join(root, 'packages/integrations', peer)
    await mkdir(join(peerDir, 'lib/module/web'), { recursive: true })
    await writeFile(
      join(peerDir, 'package.json'),
      JSON.stringify({ name: peer, version: '1.0.0', exports: { '.': './' + sheet } })
    )
    await writeFile(join(peerDir, sheet), '.editor { color: blue }')
    await writeFile(
      join(pkg, 'package.json'),
      JSON.stringify({
        name: 'thestralui',
        version: '1.0.0',
        dependencies: { [peer]: '1.0.0' },
        exports: {
          '.': './index.js',
          './rich-text': './editor.js',
          './rich-text/viewer': './viewer.js',
        },
      })
    )
    const editorCode = `import '${peer}'; export const RichTextEditor = () => 1`
    const viewerCode = 'export const RichTextViewer = () => 2'
    await writeFile(join(pkg, 'index.js'), 'export const View = () => 0')
    await writeFile(join(pkg, 'editor.js'), editorCode)
    await writeFile(join(pkg, 'viewer.js'), viewerCode)
    const isolated = measureEntries(root)
    expect(isolated.violations).toEqual([])
    expect(isolated.stylesheets).toEqual({
      [editor]: [peer + '/' + sheet],
      [editor + '#RichTextEditor']: [peer + '/' + sheet],
    })
    // The exact same stylesheet on another import must fail, as must a
    // second CSS input hidden in the editor's one emitted CSS bundle.
    await writeFile(join(pkg, 'viewer.js'), `import '${peer}'; ${viewerCode}`)
    await writeFile(join(pkg, 'editor.js'), "import './styles.css'; " + editorCode)
    const leaked = measureEntries(root).violations
    for (const key of [
      editor,
      editor + '#RichTextEditor',
      viewer,
      viewer + '#RichTextViewer',
    ])
      expect(leaked).toContainEqual(
        expect.objectContaining({ rule: 'extra-asset', snippet: key })
      )
    await writeFile(join(pkg, 'editor.js'), 'export const RichTextEditor = () => 1')
    const missing = measureEntries(root)
    expect(missing.violations).toContainEqual(
      expect.objectContaining({ rule: 'missing-asset', snippet: editor })
    )
    expect(missing.entries[editor].gzip).toBeLessThan(isolated.entries[editor].gzip)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}, 120_000)

test('only the explicit RN web adapter may retain web-lite, and native files still fail', async () => {
  const root = await mkdtemp(join(tmpdir(), 'packed-web-adapter-'))
  try {
    const adapter = 'thestralui/react-native-web'
    const lite = '@thestralui/web/react-native-compat/index'
    const fixture = join(root, 'apps/benchmarks/thestralui-bench/src')
    await mkdir(fixture, { recursive: true })
    await cp('.node-version', join(root, '.node-version'))
    await symlink(join(process.cwd(), 'node_modules'), join(root, 'node_modules'), 'dir')
    await writeFile(
      join(fixture, 'baseline-styled-view.ts'),
      'globalThis.fixtureView = 1'
    )
    for (const name of [adapter, lite, 'component']) {
      const dir = join(
        root,
        'packages',
        name === lite ? 'platforms/web' : 'thestralui',
        name
      )
      await mkdir(dir, { recursive: true })
      await writeFile(
        join(dir, 'package.json'),
        JSON.stringify({
          name,
          version: '1.0.0',
          exports: { '.': './index.js' },
          dependencies: name === lite ? {} : { [lite]: '1.0.0' },
        })
      )
      await writeFile(
        join(dir, 'index.js'),
        name === lite
          ? "export const View = 1; export * from './helper.native.js'"
          : `export * from '${lite}'`
      )
      if (name === lite)
        await writeFile(join(dir, 'helper.native.js'), 'export const Platform = 2')
    }
    const leaks = measureEntries(root).violations.map((v) => v.snippet)
    expect(leaks).toContain(`component node_modules/${lite}/index.js`)
    expect(leaks).not.toContain(`${adapter} node_modules/${lite}/index.js`)
    expect(leaks).toContain(`${adapter} node_modules/${lite}/helper.native.js`)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}, 30_000)
