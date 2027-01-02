// Run on the pinned Node/zlib. All local libraries in the graph come from release tarballs.
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import { build, type BuildOptions, type Metafile } from 'esbuild'
import type * as Workspaces from '../../../repo/build/workspaces.ts'
import type { Violation } from '../../../repo/ci/lib/exceptions.ts'

const { discoverWorkspaces }: typeof Workspaces = await import(
  new URL('../../../repo/build/workspaces.ts', import.meta.url).href
)
const root = process.cwd()
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'))
const pinnedNode = readFileSync(join(root, '.node-version'), 'utf8').trim()
if (process.versions.node !== pinnedNode)
  throw Error(`Expected Node ${pinnedNode}, got ${process.version}`)
const stage = realpathSync(mkdtempSync(join(tmpdir(), 'thestralui-packed-web-')))
const modules = join(stage, 'node_modules')
const packages = new Map<string, string>()
const subjects = new Map<string, string>()
const families: string[] = []
const entries: Record<string, { gzip: number; brotli: number; probe?: string }> = {}
const marginal: Record<string, number> = {}
const stylesheets: Record<string, string[]> = {}
const editorStyle = 'react-native-enriched-html/lib/module/web/EnrichedText.css'
// The editor peer supplies the browser's editable surface and its formatting
// rules. Count that stylesheet in both editor measurements. The viewer has
// its own entry and must never bring the editor's styles into a reader.
const expectedStylesheets = new Map([
  ['thestralui/rich-text', editorStyle],
  ['thestralui/rich-text#RichTextEditor', editorStyle],
])
const violations: Violation[] = []
const quoted = JSON.stringify
const external = ['react', 'react-dom', 'react-native']
const opts: BuildOptions & { metafile: true; write: false } = {
  absWorkingDir: stage,
  bundle: true,
  format: 'esm',
  platform: 'browser',
  // Some peer packages (react-native-screens) only ship platform-specific JS.
  // Keep the usual resolution order and include their web fallback in the measurement.
  resolveExtensions: ['.tsx', '.ts', '.jsx', '.js', '.css', '.json', '.web.js'],
  target: 'es2022',
  external,
  nodePaths: [join(root, 'node_modules')],
  define: { 'process.env.NODE_ENV': '"production"' },
  minify: true,
  treeShaking: true,
  legalComments: 'none',
  logLevel: 'silent',
  metafile: true,
  write: false,
  outdir: 'out',
}

type Fixture = { key: string; code: string; css?: boolean; probe?: string }
function emit(path: string, rule: string, snippet: string, message?: string) {
  violations.push({ path, rule, snippet, message })
}

function pack() {
  const standalone = !existsSync(join(root, 'package.json'))
  for (const workspace of discoverWorkspaces(root, { includeStandalone: standalone })) {
    const { name, relativeDir, lane } = workspace
    packages.set(name, relativeDir)
    if (
      lane !== 'regular' ||
      !(
        relativeDir === 'packages/thestralui' ||
        relativeDir.startsWith('packages/thestralui/')
      )
    )
      continue
    subjects.set(name, join(relativeDir, 'package.json'))
    families.push(name)
  }
  if (!subjects.size) throw Error('No public web packages found')
  const closure = new Set(subjects.keys())
  for (const pkg of closure) {
    const cwd = join(root, packages.get(pkg)!)
    const manifest = json(join(cwd, 'package.json'))
    for (const name of Object.keys({
      ...manifest.dependencies,
      ...manifest.optionalDependencies,
      ...manifest.peerDependencies,
    })) {
      if (packages.has(name)) closure.add(name)
    }
    const dir = join(modules, pkg)
    mkdirSync(dir, { recursive: true })
    const archive = join(stage, 'package.tgz')
    execFileSync(
      'bun',
      [
        'pm',
        'pack',
        '--ignore-scripts',
        '--quiet',
        '--gzip-level',
        '1',
        '--filename',
        archive,
      ],
      { cwd, stdio: 'pipe' }
    )
    execFileSync('tar', ['-xf', archive, '--strip-components', '1', '-C', dir])
    rmSync(archive)
  }
  // The runtime smoke probe loads the same pinned React peers a packed consumer supplies.
  for (const pkg of ['react', 'react-dom'])
    symlinkSync(join(root, 'node_modules', pkg), join(modules, pkg), 'dir')
}

function checkInputs(meta: Metafile) {
  for (const input of Object.keys(meta.inputs)) {
    if (
      ['packages', 'devtools'].some((dir) =>
        resolve(stage, input).startsWith(join(root, dir) + '/')
      )
    )
      throw Error('Workspace source resolved outside packed install: ' + input)
  }
}

async function batches(
  fixtures: Fixture[],
  inspect: (
    row: Fixture,
    output: Metafile['outputs'][string],
    sizes: { gzip: number; brotli: number }
  ) => void
) {
  for (let i = 0; i < fixtures.length; i += 32) {
    const chunk = fixtures.slice(i, i + 32)
    const names = chunk.map((row, j) => `measure/${j}.${row.css ? 'css' : 'ts'}`)
    names.forEach((name, j) => writeFileSync(join(stage, name), chunk[j].code))
    const built = await build({ ...opts, entryPoints: names, outbase: 'measure' })
    checkInputs(built.metafile)
    for (const [j, row] of chunk.entries()) {
      const suffix = row.css ? 'css' : 'js'
      const path = `out/${j}.${suffix}`
      const file = built.outputFiles.find((f) => relative(stage, f.path) === path)
      const output = built.metafile.outputs[path]
      if (!file || !output) throw Error('Missing output for ' + row.key)
      const css = output.cssBundle
      const sheet = row.css ? output : css && built.metafile.outputs[css]
      const sources = sheet
        ? Object.keys(sheet.inputs).map((input) => input.replace(/^.*node_modules\//, ''))
        : []
      const band = row.key.startsWith('band:')
      const expected = expectedStylesheets.get(band ? row.key.slice(5) : row.key)
      if (css && !band) stylesheets[row.key] = sources
      if (
        expected
          ? sources.length !== 1 || sources[0] !== expected
          : (css && !band) || sources.includes(editorStyle)
      )
        emit(
          'tests/perf/web/entry-size-baseline.json',
          sheet ? 'extra-asset' : 'missing-asset',
          row.key,
          `${row.key} emitted CSS from ${sources.join(', ') || 'no inputs'}, expected ${expected ?? 'none'}`
        )
      if (
        built.outputFiles.some((f) => !f.path.endsWith('.js') && !f.path.endsWith('.css'))
      )
        throw Error('Additional asset emitted by ' + row.key)
      const files = [
        file,
        ...built.outputFiles.filter((f) => css && relative(stage, f.path) === css),
      ]
      const gzip = files.reduce(
        (sum, f) => sum + gzipSync(f.contents, { level: 9 }).length,
        0
      )
      const brotli = files.reduce(
        (sum, f) =>
          sum +
          brotliCompressSync(f.contents, {
            params: { [constants.BROTLI_PARAM_QUALITY]: 4 },
          }).length,
        0
      )
      inspect(row, output, { gzip, brotli })
    }
  }
}

function leaks(path: string, subject: string) {
  const file = path.replace(/^.*node_modules\/(?:@[^/]+\/)?[^/]+\/?/, '')
  if (/(?:^|[./])native(?:-test)?(?:\.(?:[cm]?[jt]sx?|css)|\/)/.test(file)) return true
  // A plain Button can size a supplied icon without shipping the renderer
  // for the optional control symbols.
  if (subject === 'thestralui/button' && file.endsWith('/drawn-control-symbol.mjs'))
    return true
  // The web compatibility entry exposes the browser controls implemented by
  // web-lite. Ordinary component entries must remain independent of both.
  if (
    subject === 'thestralui/react-native-web' &&
    !path.includes('/node_modules/') &&
    (path.startsWith('node_modules/' + subject + '/') ||
      path.startsWith('node_modules/@thestralui/web/react-native-compat/index/') ||
      path.startsWith('node_modules/@thestralui/web/dist/esm/react-native-compat/'))
  )
    return false
  return /(?:^|\/)node_modules\/(?:react-native(?:-web|-reanimated)?|@thestralui\/(?:motion|reanimated|web\/(?:react-native-compat\/index|dist\/esm\/react-native-compat)|ui\/dist\/esm\/components\/media\/icon\/all))(?:\/|$)/.test(
    path
  )
}

async function probeExports(
  keys: string[],
  preload: string[] = []
): Promise<[string, Record<string, string>][]> {
  if (!keys.length) return []
  const imports = keys.map((key, i) => `import * as p${i} from ${quoted(key)}`)
  const namespaces = keys.map((key, i) => `[${quoted(key)}, p${i}]`)
  const probe = await build({
    ...opts,
    format: 'cjs',
    stdin: {
      contents: `${imports.join('\n')}
        module.exports = [${namespaces.join(',')}].map(([key, api]) => [
          key, Object.fromEntries(Object.entries(api).map(([name, value]) => [
            name, value === null ? 'null' : typeof value
          ]))
        ])`,
      resolveDir: stage,
    },
    outdir: 'probe',
  })
  checkInputs(probe.metafile)
  writeFileSync(
    join(stage, 'probe.cjs'),
    probe.outputFiles.find((file) => file.path.endsWith('.js'))!.contents
  )
  // Device JS runs with a production flag and a frame clock, including while
  // evaluating Reanimated's public module initialization.
  const setup = preload.length
    ? `globalThis.__DEV__ = false
       globalThis.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16)
       globalThis.cancelAnimationFrame = clearTimeout`
    : ''
  return JSON.parse(
    execFileSync(
      process.execPath,
      [
        ...preload,
        '-e',
        setup + '\nprocess.stdout.write(JSON.stringify(require("./probe.cjs")))',
      ],
      {
        cwd: stage,
        env: { ...process.env, NODE_ENV: 'production' },
        encoding: 'utf8',
        maxBuffer: 8 * 1024 * 1024,
      }
    )
  )
}

async function measure() {
  pack()
  mkdirSync(join(stage, 'measure'))
  const whole: Fixture[] = []
  const named: Fixture[] = []
  const web: string[] = []
  const native: string[] = []
  const styles = new Map<string, string[]>()
  const packagesToMeasure = Array.from(subjects.keys())
  for (const name of packagesToMeasure) {
    const manifest = json(join(modules, name, 'package.json'))
    if (!manifest.exports) throw Error('Expected a public export map for ' + name)
    for (const subpath of Object.keys(manifest.exports)) {
      if (!subpath.startsWith('.') || subpath.includes('*'))
        throw Error('Expected a concrete public subpath: ' + name + ' ' + subpath)
      const key = name + (subpath === '.' ? '' : subpath.slice(1))
      const nativeEntry =
        subpath === './native' ||
        subpath.startsWith('./glass/native') ||
        subpath === './gesture-handler' ||
        subpath === './animations/reanimated'
      if (
        name === 'thestralui' &&
        subpath !== '.' &&
        subpath !== './package.json' &&
        !key.endsWith('.css') &&
        !nativeEntry
      ) {
        subjects.set(key, subjects.get(name)!)
        families.push(key)
      }
      if (key.endsWith('.css')) {
        whole.push({ key, css: true, code: `@import ${quoted(key)};` })
        styles.set(name, [...(styles.get(name) ?? []), key])
      } else {
        whole.push({ key, code: `import * as api from ${quoted(key)}; export {api};` })
        if (nativeEntry) native.push(key)
        else web.push(key)
      }
    }
  }
  const rows = await probeExports(web)
  // Explicit native subpaths need the same host bindings used by the repo's native contract tests.
  const adapter = join(
    import.meta.dirname,
    '../../packed-consumers/v3-canary/test-setup-native.cjs'
  )
  rows.push(...(await probeExports(native, ['--require', adapter])))
  for (const [key, exports] of rows) {
    for (const [symbol, probe] of Object.entries(exports).sort(([a], [b]) =>
      a.localeCompare(b, 'en-US')
    )) {
      named.push({
        key: key + '#' + symbol,
        probe,
        code: `export {${quoted(symbol)} as subject} from ${quoted(key)};`,
      })
    }
  }
  // A family whose members now share an entry with other families still
  // measures the same public exports. The complete entry and every name
  // above are always measured independently.
  const reference = join(root, 'tests/perf/web/entry-size-baseline.json')
  const projections: Record<string, Record<string, string[]>> = existsSync(reference)
    ? (json(reference).familyExports ?? {})
    : {}
  const imports = new Map<string, string>()
  const groups = new Set<string>()
  for (const [key, members] of Object.entries(projections)) {
    if (subjects.has(key) || !Object.keys(members).length)
      throw Error('Invalid packed family ' + key)
    const source = Object.entries(members).map(([route, names]) => {
      if (!names.length || !rows.some(([entry]) => entry === route))
        throw Error('Invalid packed family path ' + route)
      return `export { ${names.map((name) => quoted(name)).join(', ')} } from ${quoted(route)}`
    })
    const path = `./family-${imports.size}.ts`
    writeFileSync(join(stage, 'measure', path), source.join('\n'))
    imports.set(key, path)
    whole.push({ key, code: `export * as api from ${quoted(path)}` })
    if (Object.keys(members).some((route) => native.includes(route))) continue
    subjects.set(key, subjects.get('thestralui')!)
    groups.add(key)
  }
  await batches([...whole, ...named], (row, output, sizes) => {
    entries[row.key] = row.probe ? { ...sizes, probe: row.probe } : sizes
    if (!subjects.has(row.key)) return
    const inputs = Object.entries(output.inputs)
      .filter(([, v]) => v.bytesInOutput > 0)
      .map(([p]) => p)
    const externalImports = output.imports
      .filter((i) => i.external)
      .map((i) => 'node_modules/' + i.path)
    for (const input of new Set(
      [...inputs, ...externalImports].filter((path) => leaks(path, row.key))
    )) {
      const local = input.includes('node_modules/')
        ? input.substring(input.lastIndexOf('node_modules/'))
        : input
      emit(
        subjects.get(row.key)!,
        'default-entry-leak',
        row.key + ' ' + local,
        `${row.key} retains ${local}`
      )
    }
  })
  const styled = readFileSync(
    join(root, 'apps/benchmarks/thestralui-bench/src/baseline-styled-view.ts'),
    'utf8'
  )
  families.push(...groups)
  const sizes: Record<string, number> = {}
  await batches(
    [
      { key: 'band:styled', code: styled },
      ...families.map((name) => ({
        key: 'band:' + name,
        code: [
          styled,
          ...(styles.get(name) ?? []).map((key) => `import ${quoted(key)}`),
          `export * as api from ${quoted(imports.get(name) ?? name)};`,
        ].join('\n'),
      })),
    ],
    (row, _output, size) => {
      sizes[row.key] = size.gzip
    }
  )
  for (const name of families) {
    marginal[name] = Math.max(0, sizes['band:' + name] - sizes['band:styled'])
  }
  return {
    node: process.versions.node,
    zlib: process.versions.zlib,
    entries: Object.fromEntries(
      Object.entries(entries).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    ),
    marginal,
    stylesheets,
    violations,
  }
}
try {
  const result = JSON.stringify(await measure()) + '\n'
  // Gate self-tests run this worker against temporary package trees.
  if (
    process.env.PERFORMANCE_BUDGETS_SIZE_REPORT &&
    root === resolve(import.meta.dirname, '../../..')
  )
    writeFileSync(process.env.PERFORMANCE_BUDGETS_SIZE_REPORT, result)
  process.stdout.write(result)
} finally {
  rmSync(stage, { recursive: true, force: true })
}
