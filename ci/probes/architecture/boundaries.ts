import { posix } from 'node:path'
import ts from 'typescript-ast'
import {
  exportEntry,
  type Finding,
  type Project,
  type Source,
  type Workspace,
} from './project'

// The implementation and tests of tooling can depend on the libraries they inspect.
const toolPackages = new Set([
  '@thestralui/babel-plugin-fully-specified',
  '@thestralui/build',
  '@thestralui/cli',
  '@thestralui/codemod-flat-values',
  '@thestralui/eslint-plugin',
  '@thestralui/generate-themes',
  '@thestralui/language-service',
  '@thestralui/native-bundle',
  '@thestralui/native-ci',
  '@thestralui/vite-plugin-internal',
  'create-thestralui',
  'thestralui-language-service',
])
const foundations = new Set([
  '@thestralui/animation-helpers',
  '@thestralui/colors',
  '@thestralui/constants',
  '@thestralui/helpers',
  '@thestralui/simple-hash',
  '@thestralui/style-grammar',
  '@thestralui/types',
])
const componentPackages = new Set(['@thestralui/logo', '@thestralui/local-icons'])
const testPath =
  /(?:^|\/)(?:catalog|tests?|fixtures?|__tests__|__fixtures__|__mocks__|test-utils(?:-[^/.]+)?|\.storybook|demos?)(?:\/|\.|$)|\.(?:test(?:-d)?|spec|stories)(?:\.|$)/
const testWorkspace =
  /(?:^(?:tests|apps\/(?:harness|expo-go))(?:\/|$)|\/(?:[^/]+-tests?|test-design-system)$)/

function layer(pkg: Workspace) {
  if (testWorkspace.test(pkg.dir) || toolPackages.has(pkg.name)) return 4
  if (pkg.name === 'thestralui' || pkg.name === '@thestralui/ui') return 3
  if (pkg.dir.startsWith('code/ui/') || componentPackages.has(pkg.name)) return 2
  if (foundations.has(pkg.name)) return 0
  if (pkg.dir.startsWith('packages/content/fonts/')) return 1
  if (/^code\/(?:core|packages)\//.test(pkg.dir) && pkg.name !== '@thestralui/sandbox-ui')
    return 1
  return 4
}

function hasTarget(target: unknown): boolean {
  if (typeof target === 'string') return target.startsWith('./')
  return !!target && typeof target === 'object' && Object.values(target).some(hasTarget)
}

function publicEntry(pkg: Workspace, entry: string) {
  const exports = pkg.manifest.exports
  // A legacy main/module entry publishes the root, without declaring public subpaths.
  if (exports === undefined) return entry === '.'
  return hasTarget(exportEntry(exports, entry)?.target)
}

// A package can publish a Vite integration alongside its runtime. The compiler
// dependency belongs to the tooling layer only if the exported adapter is its
// sole consumer and no production library can reach that adapter.
function isolatedViteAdapters(project: Project, byName: Map<string, Workspace>) {
  const adapters = new Map<
    Workspace,
    {
      entry: Source
      plugin: Workspace
      manifestEdge: string
      aliasesEntry: (target: unknown) => boolean
    }
  >()
  for (const pkg of project.packages) {
    const { exports, peerDependencies, peerDependenciesMeta, dependencies } = pkg.manifest
    if (
      layer(pkg) !== 1 ||
      !peerDependencies?.vite ||
      peerDependenciesMeta?.vite?.optional !== true ||
      !hasTarget(exports?.['.']) ||
      !hasTarget(exports?.['./vite'])
    )
      continue

    const source = project.files.find((file) => file.pkg === pkg)
    const entry = source && project.resolve(source, pkg.name + '/vite')
    if (
      !entry ||
      entry.pkg !== pkg ||
      testPath.test(entry.path) ||
      !entry.imports.some((e) => e.specifier === 'vite')
    )
      continue

    // Check every conditional export, including Node-only and declaration aliases.
    const moduleName = (path: string) =>
      path
        .replace(/^(?:dist\/(?:esm|cjs)|types)\//, 'src/')
        .replace(/(?:\.d)?\.[cm]?[jt]sx?$/, '')
        .replace(/\.(?:native|web|ios|android)$/, '')
    const entryName = moduleName(posix.relative(pkg.dir, entry.path))
    function aliasesEntry(target: unknown): boolean {
      if (typeof target === 'string')
        return target.includes('*') || moduleName(posix.normalize(target)) === entryName
      return (
        !!target && typeof target === 'object' && Object.values(target).some(aliasesEntry)
      )
    }
    if (
      Object.entries(exports).some(
        ([key, value]) => key !== './vite' && aliasesEntry(value)
      ) ||
      ['source', 'main', 'module', 'browser', 'react-native', 'types', 'typings'].some(
        (key) => aliasesEntry(pkg.manifest[key])
      )
    )
      continue

    for (const { specifier, runtime } of entry.imports) {
      const plugin = byName.get(specifier)
      if (
        !runtime ||
        !plugin?.dir.startsWith('devtools/bundlers/') ||
        !plugin.manifest.peerDependencies?.vite ||
        !publicEntry(plugin, '.') ||
        project.resolve(entry, specifier)?.pkg !== plugin
      )
        continue
      const optionalPeer =
        peerDependencies[specifier] && peerDependenciesMeta[specifier]?.optional === true
      if (!dependencies?.[specifier] && !optionalPeer) continue
      const field = dependencies?.[specifier] ? 'dependencies' : 'peerDependencies'
      adapters.set(pkg, {
        entry,
        plugin,
        manifestEdge: field + ' ' + specifier,
        aliasesEntry,
      })
    }
  }

  // An incoming production edge, even through a relative re-export, makes the
  // adapter a runtime dependency. Keep both manifest and source diagnostics.
  for (const file of project.files) {
    if (!adapters.size) break
    if (layer(file.pkg) >= 4 || testPath.test(file.path)) continue
    for (const edge of file.imports) {
      const adapter = adapters.get(file.pkg)
      // The source resolver does not index dist or types. Check relative
      // references to those artifacts against the same aliases as exports.
      if (adapter && edge.specifier.startsWith('.')) {
        const relative = posix.relative(file.pkg.dir, file.path)
        const target = posix.join(
          posix.dirname(relative),
          edge.specifier.split(/[?#]/, 1)[0]
        )
        if (adapter.aliasesEntry(target)) adapters.delete(file.pkg)
      }
      for (const platform of ['web', 'native', 'ios', 'android'] as const) {
        const target = project.resolve(file, edge.specifier, platform, edge.mode)
        if (target && adapters.get(target.pkg)?.entry === target)
          adapters.delete(target.pkg)
        if (
          adapter &&
          target?.pkg === adapter.plugin &&
          (file !== adapter.entry || edge.specifier !== adapter.plugin.name)
        )
          adapters.delete(file.pkg)
      }
    }
  }
  return adapters
}

const networkApis = new Set(['fetch', 'XMLHttpRequest', 'WebSocket'])

function networkApi(callee: ts.Expression, checker: ts.TypeChecker) {
  const base =
    ts.isPropertyAccessExpression(callee) || ts.isElementAccessExpression(callee)
      ? callee.expression
      : callee
  if (!ts.isIdentifier(base) || checker.getSymbolAtLocation(base)?.declarations?.length)
    return
  if (ts.isIdentifier(callee))
    return networkApis.has(callee.text) ? callee.text : undefined
  if (!['window', 'globalThis', 'self'].includes(base.text)) return
  const property = ts.isPropertyAccessExpression(callee)
    ? callee.name.text
    : ts.isElementAccessExpression(callee) &&
        ts.isStringLiteralLike(callee.argumentExpression)
      ? callee.argumentExpression.text
      : ''
  if (networkApis.has(property)) return base.text + '.' + property
}

export function checkBoundaries(project: Project): Finding[] {
  const findings: Finding[] = []
  const byName = new Map(project.packages.map((pkg) => [pkg.name, pkg]))
  const adapters = isolatedViteAdapters(project, byName)
  const byDir = [...project.packages].sort((a, b) => b.dir.length - a.dir.length)

  function upward(
    source: Workspace,
    target: Workspace | undefined,
    path: string,
    edge: string
  ) {
    if (!target) return
    const adapter = adapters.get(source)
    const tooling =
      adapter?.plugin === target &&
      ((path === adapter.entry.path && edge === target.name) ||
        (path === source.dir + '/package.json' && edge === adapter.manifestEdge))
    const sourceLayer = tooling ? 4 : layer(source)
    if (sourceLayer < layer(target)) {
      findings.push({
        id: 'S-15',
        path,
        detail: edge,
        reason: `${source.name} reaches the higher-layer ${target.name} through ${edge}. Move the dependency to its owning layer.`,
      })
    }
  }

  for (const pkg of project.packages) {
    for (const kind of [
      'dependencies',
      'peerDependencies',
      'optionalDependencies',
    ] as const) {
      for (const name of Object.keys(pkg.manifest[kind] ?? {}))
        upward(pkg, byName.get(name), pkg.dir + '/package.json', kind + ' ' + name)
    }
  }

  for (const file of project.files) {
    const { pkg, path } = file
    const prod = !testWorkspace.test(pkg.dir) && !testPath.test(path)
    const library = prod && layer(pkg) < 4
    for (const { specifier, node } of file.imports) {
      const relative = specifier.startsWith('./') || specifier.startsWith('../')
      const physical = relative ? posix.join(posix.dirname(path), specifier) : specifier
      // Relative CSS, JSON and built files are boundaries too, even without a source AST.
      const name = specifier
        .split('/')
        .slice(0, specifier.startsWith('@') ? 2 : 1)
        .join('/')
      const resolved = project.resolve(file, specifier)
      const target = relative
        ? (resolved?.pkg ??
          byDir.find((p) => physical === p.dir || physical.startsWith(p.dir + '/')))
        : (byName.get(name) ?? resolved?.pkg)
      if (
        target &&
        (relative || !byName.has(name)
          ? target !== pkg
          : !publicEntry(target, '.' + specifier.slice(name.length)))
      ) {
        findings.push({
          id: 'S-12',
          path,
          detail: specifier,
          line: file.ast.getLineAndCharacterOfPosition(node.getStart()).line + 1,
          reason:
            relative || !byName.has(name)
              ? `${pkg.name} reads ${physical} across the ${target.name} workspace boundary. Migrate to an exported entry.`
              : `${pkg.name} references ${specifier}, which ${target.name} does not publish in its exports map.`,
        })
      }
      if (
        prod &&
        (testPath.test(physical) ||
          (resolved && testPath.test(resolved.path)) ||
          (target && testWorkspace.test(target.dir)))
      ) {
        findings.push({
          id: 'S-13',
          path,
          detail: specifier,
          line: file.ast.getLineAndCharacterOfPosition(node.getStart()).line + 1,
          reason: `${pkg.name} imports ${specifier} from its production source. Move the shared code into a production entry.`,
        })
      }
      if (!library) continue
      const next = /^next(?:\/|$)/.test(specifier)
      if (
        (next &&
          pkg.name !== '@thestralui/next-theme' &&
          pkg.name !== '@thestralui/next-plugin') ||
        /^(?:expo-router(?:\/|$)|@supabase\/|@\/|@elevate\/)/.test(specifier) ||
        /^(?:src\/)?(?:server|app|infrastructure|application)(?:\/|$)/.test(physical) ||
        (relative &&
          /\/(?:src\/)?(?:server|app|infrastructure|application)(?:\/|$)/.test(physical))
      ) {
        findings.push({
          id: 'S-14',
          path,
          detail: specifier,
          line: file.ast.getLineAndCharacterOfPosition(node.getStart()).line + 1,
          reason: `${pkg.name} directly imports product dependency ${specifier}. Inject the application contract at the call site.`,
        })
      }
      upward(pkg, target ?? resolved?.pkg, path, specifier)
    }
    if (library) {
      const visit = (node: ts.Node) => {
        if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
          const api = networkApi(node.expression, project.checker)
          if (api) {
            findings.push({
              id: 'S-14',
              path,
              detail: node.getText(file.ast),
              line: file.ast.getLineAndCharacterOfPosition(node.getStart()).line + 1,
              reason: `${pkg.name} makes a direct ${api} request here. Move product I/O into the consuming application.`,
            })
          }
        }
        ts.forEachChild(node, visit)
      }
      visit(file.ast)
    }
  }
  return findings
}
