import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { SourceMap } from 'node:module'
import { createTestWorkspace } from '../../../../repo/ci/lib/test-workspace'
import {
  generateIslandEntrySource,
  generateIslandLoaderSource,
  linkIslandHosts,
} from '@thestralui/compiler'
import { build, transformSync } from 'esbuild'
import { expect, onTestFinished, test } from 'vitest'

const root = resolve(process.cwd(), '../../..')

async function bundleIsland(contents: string) {
  // Metro retains all exports from a module. The bridge must stay independent
  // of live CSS generation even without export-level tree shaking.
  const result = await build({
    stdin: { contents, resolveDir: root },
    format: 'esm',
    platform: 'browser',
    bundle: true,
    write: false,
    treeShaking: false,
    tsconfigRaw: {},
    external: ['./config.js', './fixture.js', 'react', 'react/*', 'react-dom'],
    define: {
      'process.env.NODE_ENV': '"production"',
      'process.env.THESTRALUI_TARGET': '"web"',
      'process.env.THESTRALUI_RUNTIME': '"island"',
    },
  })
  return result.outputFiles[0]!.text
}

test('the compiled theme bridge replays layers without shipping the live CSS emitter', async () => {
  const source = generateIslandEntrySource({
    integration: 'test',
    island: {
      id: 'fixture',
      entry: resolve(root, 'entry.js'),
      loader: resolve(root, 'loader.js'),
      module: resolve(root, 'fixture.js'),
    },
    configPath: resolve(root, 'config.js'),
    scriptUrl: '/fixture.js',
    cssHref: '/fixture.css',
  })
  const compiled = await bundleIsland(source)
  expect(compiled).toContain('inlineClassName')
  expect(compiled.includes('tvar_')).toBe(false)

  const live = await bundleIsland("export { ThemeUpdate } from 'thestralui'")
  expect(live.includes('tvar_')).toBe(true)
})

test('island linking preserves source locations and leaves stateful setup intact', async () => {
  const workspace = createTestWorkspace('island-hosts-')
  onTestFinished(workspace.dispose)
  expect(linkIslandHosts(workspace.root).size).toBe(0)
  const file = (name: string, contents: string) => {
    const path = resolve(workspace.root, 'node_modules/thestralui', name)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, contents)
    return path
  }
  file(
    'package.json',
    JSON.stringify({
      name: 'thestralui',
      exports: {
        '.': { browser: './entries/index.mjs' },
        './package.json': './package.json',
      },
    })
  )
  file('setup/runtime.mjs', 'import {')
  expect(linkIslandHosts(workspace.root).size).toBe(0)
  file('entries/index.mjs', 'export {}')
  expect(() => linkIslandHosts(workspace.root)).toThrow(/Unable to parse/)
  file(
    'setup/runtime.mjs',
    "import { installBindings } from './bindings.mjs'; installBindings()"
  )
  file('setup/host.mjs', 'export const read = () => 42')
  const setup = file(
    'setup/bindings.mjs',
    `
    import { bindEvents, bindState, bindTools, bindWindow, bindActive } from './ports.mjs'
    import * as events from './host.mjs'
    export function installBindings() {
      bindEvents({ listen: events.read })
      bindTools({ read: events.read, open: events.read })
      bindState({ subscribe: events.read })
      bindWindow({ position: events.read })
      bindActive({ onChange: events.read })
    }
  `
  )
  const ports = `
    let listen, subscribe, read, open, position, onChange
    function __bindWindow_position(value) { position = value }
    function __bindActive_onChange(value) { onChange = value; onChange() }
    function bindWindow(host) { __bindWindow_position(host.position) }
    function bindActive(host) { __bindActive_onChange(host.onChange) }
    export { bindWindow, bindActive, position }
    function bindTools(host) { read = host.read; open = host.open }
    function bindEvents(host) { ({ listen } = host) }
    function bindState(host) { subscribe = host.subscribe; subscribe() }
    export { bindEvents, bindState, bindTools, listen, subscribe, read, open }
  `
  const receiver = file('setup/ports.mjs', ports)
  const linked = linkIslandHosts(workspace.root)
  const result = linked.get(receiver)!
  expect(result.map?.sourcesContent).toEqual([ports])
  expect(result.map?.sources).toEqual([receiver])
  expect(result.map?.mappings).toBeTruthy()
  const map = new SourceMap(JSON.parse(JSON.stringify(result.map)))
  const stateLine = (source: string) =>
    source.split('\n').findIndex((line) => line.includes('function bindState'))
  expect(map.findEntry(stateLine(result.code), 4)).toMatchObject({
    originalLine: stateLine(ports),
    originalColumn: 4,
  })
  expect(linked.get(setup)?.code).not.toContain('bindTools(')
  expect(linked.get(setup)?.code).toContain('bindState({ subscribe: events.read })')
  expect(linked.get(setup)?.code).not.toContain('bindEvents({ listen: events.read })')
  expect(linked.get(setup)?.code).not.toContain('bindWindow(')
  expect(linked.get(setup)?.code).toContain('bindActive({ onChange: events.read })')
  const output = await build({
    stdin: {
      contents: `import { listen, read, open, position } from './ports.mjs'; export const offset = position(); export const value = listen(); export const tools = read() + open()`,
      resolveDir: dirname(receiver),
    },
    write: false,
    bundle: true,
    format: 'cjs',
    plugins: [
      {
        name: 'island-hosts',
        setup(context) {
          context.onLoad({ filter: /\.mjs$/ }, ({ path }) => {
            const module = linked.get(path)
            if (module) return { contents: module.code }
          })
        },
      },
    ],
  })
  const module = { exports: {} as { value: number; tools: number; offset: number } }
  runInNewContext(output.outputFiles[0].text, { module })
  expect(module.exports.offset).toBe(42)
  expect(module.exports.value).toBe(42)
  expect(module.exports.tools).toBe(84)
  expect(output.outputFiles[0].text).not.toContain('bindState')
})

test('overlapping builds can activate the same island id and URL in one document', async () => {
  const scripts: { onload(): void }[] = []
  const document = {
    currentScript: undefined as object | undefined,
    querySelectorAll: () => [{ getAttribute: () => '/fixture.css' }],
    createElement: () => ({}),
    head: { appendChild: (script: { onload(): void }) => scripts.push(script) },
  }
  const scope = {}
  const loaded: unknown[] = []
  const evaluate = (source: string) => {
    const module = { exports: {} as { default: Function; Island: Function } }
    const react = {
      useEffect: (effect: () => void) => effect(),
      useState: () => [null, (update: () => unknown) => loaded.push(update())],
      createElement: () => null,
    }
    runInNewContext(transformSync(source, { format: 'cjs' }).code, {
      module,
      globalThis: scope,
      document,
      require: (name: string) => (name === 'react' ? react : {}),
    })
    return module.exports
  }
  const builds = ['first', 'second'].map((name) => ({
    integration: 'test',
    island: {
      id: 'fixture',
      entry: resolve(root, name, 'entry.js'),
      loader: resolve(root, name, 'loader.js'),
      module: resolve(root, name, 'fixture.js'),
    },
    configPath: resolve(root, name, 'config.js'),
    scriptUrl: '/fixture.js',
    cssHref: '/fixture.css',
  }))
  const loaders = builds.map(
    (input) => evaluate(generateIslandLoaderSource(input)).default
  )
  expect(Object.keys(scope)).toEqual([])
  loaders.forEach((load) => load({}))
  expect(scripts).toHaveLength(2)
  const entries = builds.map((input, index) => {
    document.currentScript = scripts[index]
    return evaluate(generateIslandEntrySource(input)).Island
  })
  document.currentScript = undefined
  scripts[1].onload()
  scripts[0].onload()
  await Promise.resolve()
  expect(loaded).toHaveLength(2)
  expect(loaded[0]).toBe(entries[1])
  expect(loaded[1]).toBe(entries[0])
  expect(scope).not.toHaveProperty('__thestralui_islands__')
  for (const script of scripts)
    expect(script).not.toHaveProperty('__thestralui_islands__')
})
