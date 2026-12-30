import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { buildSync } from 'esbuild'

const root = resolve(import.meta.dirname, '../..')
const workspace = join(root, 'apps/harness/private-ui')
const dist = join(workspace, 'dist')

// Private clients share the mounted UI runtime with the public package.
// Keep these paths out of both public export maps, including wildcard routes.
const components = {
  alert: 'feedback/alert/index',
  'aspect-ratio': 'layout/aspect-ratio/index',
  badge: 'feedback/badge/index',
  breadcrumbs: 'navigation/breadcrumbs/index',
  chip: 'actions/chip/index',
  empty: 'feedback/empty/index',
  'fast-list': 'layout/fast-list/index',
  kbd: 'typography/kbd/index',
  skeleton: 'feedback/skeleton/index',
  'navigation-theme': 'navigation/navigation-stack/use-native-navigation-theme',
  'navigation-stack': 'navigation/navigation-bar/stack',
  'navigation-tabs': 'navigation/navigation-tabs/tabs',
}
const adapters = {
  'expo-stack': 'apps/harness/src/adapters/stackRouter.tsx',
  'expo-tabs': 'apps/harness/src/adapters/tabRouter.tsx',
  'react-navigation': 'apps/harness/src/adapters/reactNavigation.ts',
  'legend-list': 'packages/integrations/rendering/legend-list/src/list.ts',
}

function assertPrivate(routes: Record<string, unknown>, path: string) {
  const entry = './' + path
  if (Object.hasOwn(routes, entry)) {
    if (routes[entry] !== null) throw Error('Private UI export: ' + entry)
    return
  }
  const key = Object.keys(routes)
    .filter((pattern) => pattern.includes('*'))
    .sort((a, b) => b.indexOf('*') - a.indexOf('*') || b.length - a.length)
    .find((pattern) => {
      const [prefix, suffix] = pattern.split('*')
      return entry.startsWith(prefix) && entry.endsWith(suffix)
    })
  if (key && routes[key] !== null) throw Error('Private UI export: ' + entry)
}

function check() {
  const manifest = (dir: string) =>
    JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  const aliases = manifest(workspace)
  if (aliases.private !== true) throw Error('The UI aliases must be private')
  assertPrivate(aliases.exports, 'web/navigation')
  assertPrivate(aliases.exports, 'types/navigation')
  const published = manifest(join(root, 'packages/thestralui')).exports
  const ui = manifest(join(root, 'packages/ui')).exports
  const source = join(root, 'packages/ui/src/components')
  const folders = new Set(Object.values(components).map((entry) => dirname(entry)))
  // These views are children of the navigation entry points, with no
  // independently importable alias.
  for (const name of readdirSync(join(source, 'navigation'))) {
    if (name.startsWith('navigation-')) folders.add('navigation/' + name)
  }
  folders.add('layout/section-scroll-view')
  for (const name of [...Object.keys(components), ...Object.keys(adapters)]) {
    assertPrivate(published, name)
  }
  for (const dir of folders) {
    assertPrivate(published, basename(dir))
    for (const file of readdirSync(join(source, dir), {
      recursive: true,
      encoding: 'utf8',
    })) {
      if (/\.tsx?$/.test(file)) {
        assertPrivate(ui, 'components/' + dir + '/' + file.replace(/\.tsx?$/, ''))
      }
    }
  }
}

function build() {
  rmSync(dist, { recursive: true, force: true })
  mkdirSync(dist, { recursive: true })
  const write = (name: string, code: string) =>
    writeFileSync(join(dist, name), code + '\n')
  // The browser adapter belongs to this private package, including in a release
  // installed outside the workspace. The nested path is not a package export.
  for (const format of ['esm', 'cjs'] as const) {
    buildSync({
      entryPoints: [join(workspace, 'navigation.ts')],
      outfile: join(dist, 'web/navigation.' + (format === 'esm' ? 'mjs' : 'cjs')),
      bundle: true,
      packages: 'external',
      format,
      target: 'es2020',
    })
  }
  // Both apps/harness/private-ui and node_modules/@thestralui/private-ui
  // are three directories below the root of their respective installation.
  const ui = '../../../../node_modules/@thestralui/ui'
  for (const [route, entry] of Object.entries(components)) {
    const setup =
      "import '../../../../node_modules/thestralui/dist/esm/setup/private.mjs'\n"
    const esm = ui + '/dist/esm/components/' + entry
    const navigation = route.startsWith('navigation-')
    write(
      route + '.mjs',
      setup +
        (navigation ? "import './web/navigation.mjs'\n" : '') +
        `export * from '${esm}.mjs'`
    )
    write(route + '.native.js', `export * from '${esm}.native.js'`)
    write(
      route + '.cjs',
      (navigation ? "require('./web/navigation.cjs')\n" : '') +
        `module.exports = require('${ui}/dist/cjs/components/${entry}.cjs')`
    )
    write(route + '.d.ts', `export * from '${ui}/types/components/${entry}'`)
  }
  for (const [route, input] of Object.entries(adapters)) {
    const source = join(root, input)
    const native = source.replace(/\.tsx?$/, '.native.ts')
    for (const extension of ['.native.js', '.mjs', '.cjs']) {
      buildSync({
        entryPoints: [extension === '.native.js' && existsSync(native) ? native : source],
        outfile: join(dist, route + extension),
        bundle: true,
        packages: 'external',
        jsx: 'automatic',
        format: extension === '.cjs' ? 'cjs' : 'esm',
        target: 'es2020',
      })
    }
    write(route + '.d.ts', `export * from './types/${input.replace(/\.tsx?$/, '')}'`)
  }
}

if (process.argv.includes('--clean')) rmSync(dist, { recursive: true, force: true })
else if (process.argv.includes('--check')) check()
else {
  check()
  build()
}
