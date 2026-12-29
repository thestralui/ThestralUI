import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import ts from 'typescript-ast'
import {
  collectImports,
  exportTarget,
  loadProject,
  type Platform,
  type Project,
  type Source,
  type Workspace,
} from '../../../ci/probes/architecture/project'
import ciRoot from './ci-root.json'
import { compilePortable, emitPortable, parseFile, uiSources } from './declarations'
import { integrationGraph, integrationOwners, projectedIntegration } from './integrations'
import { inspectNative } from './native'
import {
  allowsExternal,
  allowsPackage,
  allowsToolInput,
  legacy,
  owner,
  packageName,
  uiLayer,
  validOwner,
} from './policy'
import { inspectSyntax } from './syntax'

const compilerCore = 'devtools/compiler/src/core/'
const compilerTool = 'devtools/compiler/'
const cli = 'devtools/cli/'
const platforms: Platform[] = ['compiler', 'web', 'default', 'native', 'ios', 'android']
const test =
  /\/(?:__tests__|__mocks__|tests?|fixtures?)\/|\.(?:spec|test(?:-d)?|stories)\./
const isModel = /\.model(?:\.d)?\.ts$/
const componentGroups = new Set([
  'layout',
  'surfaces',
  'typography',
  'actions',
  'forms',
  'overlays',
  'navigation',
  'feedback',
  'media',
  'data-display',
])

// A shared unsuffixed helper can belong to the native graph. Conversely, an
// explicit .native import in a browser entry cannot confer native privileges.
function nativeOnly(project: Project) {
  const native = new Set<Source>()
  const other = new Set<Source>()
  const entries = new Map<Workspace, Source>()
  for (const file of project.files) {
    if (
      owner(file.pkg).startsWith('integrations/') ||
      projectedIntegration.has(file.path)
    )
      entries.set(file.pkg, file)
  }
  for (const condition of platforms) {
    const reached = new Set<Source>()
    const graph = ['native', 'ios', 'android'].includes(condition) ? native : other
    for (const [pkg, file] of entries) {
      const exports = pkg.manifest.exports
      const keys = Object.keys(exports ?? {}).filter((key) => key.startsWith('./'))
      for (const key of ['.', ...keys]) {
        for (const mode of ['import', 'require'] as const) {
          if (exports && !exportTarget(exports, key, condition, mode)) continue
          const entry = project.resolve(file, pkg.name + key.slice(1), condition, mode)
          if (entry) reached.add(entry)
        }
      }
    }
    for (const file of reached) {
      graph.add(file)
      for (const edge of file.imports) {
        const next = project.resolve(file, edge.specifier, condition, edge.mode)
        if (next?.pkg === file.pkg) reached.add(next)
      }
    }
  }
  return new Set([...native].filter((file) => !other.has(file)))
}

export function inspect(root: string, paths: string[]) {
  const project = loadProject(root)
  const native = nativeOnly(project)
  const byName = new Map(project.packages.map((pkg) => [pkg.name, pkg]))
  const packages = [...project.packages].sort((a, b) => b.dir.length - a.dir.length)
  // The new sources share existing npm identities until the facade switches.
  // Resolve relative imports between these trees by the same ring rules as
  // workspaces, without changing who currently owns a published entry.
  const pending = ['core', 'contracts', 'ui', 'platforms/web', 'platforms/native'].map(
    (ring) => ({
      name: '@thestralui/' + ring.split('/').at(-1),
      dir: 'packages/' + ring,
      manifest: {},
    })
  )
  const integrations = integrationOwners(paths, packages)
  const authored = integrationGraph(root, paths, integrations)
  const find = (path: string) =>
    packages.find((pkg) => path.startsWith(pkg.dir + '/')) ??
    pending.find(
      (pkg) => path.startsWith(pkg.dir + '/src/') || path.startsWith(pkg.dir + '/types/')
    ) ??
    integrations.find((pkg) => path.startsWith(pkg.dir + '/'))
  const findings: Record<string, number> = {}
  function emit(path: string, rule: string, detail: string) {
    const key = [path, rule, detail.replaceAll(root + '/', '').replace(/\s+/g, ' ')].join(
      ' | '
    )
    findings[key] = (findings[key] ?? 0) + 1
  }

  for (const pkg of integrations) {
    const ring = owner(pkg)
    if (!validOwner(ring)) emit(pkg.dir, 'unclassified', ring)
    inspectNative(root, pkg, ring, paths, emit)
  }

  for (const pkg of packages) {
    const ring = owner(pkg)
    if (ring === 'fixture') continue
    const path = pkg.dir + '/package.json'
    // The manifest declares its policy. Moving a file or changing one field
    // cannot silently opt a package into a less restrictive ring.
    if (pkg.dir.startsWith('packages/') && pkg.manifest.thestralui?.ring !== ring)
      emit(path, 'manifest-ring', 'expected thestralui.ring = ' + ring)
    if (ring !== 'devtools' && !validOwner(ring)) emit(path, 'unclassified', ring)
    for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
      for (const name of Object.keys(pkg.manifest[field] ?? {})) {
        if (ring === 'devtools') {
          if (
            path.startsWith(compilerTool) &&
            byName.get(name)?.dir.concat('/').startsWith(cli)
          )
            emit(path, 'compiler-direction', name)
          if (!allowsToolInput(path, name)) emit(path, 'manifest', field + ' ' + name)
          continue
        }
        const target = byName.get(name)
        if (
          !(target
            ? allowsPackage(ring, owner(target))
            : allowsExternal(ring, name, path, false, false))
        ) {
          emit(path, 'manifest', field + ' ' + name)
        }
      }
    }
    if (ring !== 'devtools') inspectNative(root, pkg, ring, paths, emit)
  }

  const ui = uiSources(
    root,
    paths.filter(
      (path) =>
        /^packages\/ui\/(src|types)\/.*\.[cm]?[jt]sx?$/.test(path) && !test.test(path)
    )
  )

  // Shared modules (including the registry schema) live at components/ itself.
  // Check each component once, irrespective of the number of parts or variants.
  const folders = new Set<string>()
  for (const path of ui.files.keys()) {
    const component = path.match(/^packages\/ui\/src\/components\/([^/]+)\/([^/]+)(?=\/)/)
    if (!component) continue
    const [dir, group, name] = component
    if (folders.has(dir)) continue
    folders.add(dir)
    if (!componentGroups.has(group)) emit(dir, 'component-group', group)
    if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name)) emit(dir, 'component-name', name)
    if (!ui.files.has(dir + '/index.ts')) emit(dir, 'component-entry', 'index.ts')
  }

  function inspectFile(file: Source, emitted = false) {
    const { path, pkg, ast } = file
    const ring = isModel.test(path) ? 'core' : owner(pkg)
    const production = ring !== 'fixture' && !test.test(path)
    if (!emitted) {
      const checker = sources.has(path)
        ? project.checker
        : ui.files.has(path)
          ? ui.checker
          : undefined
      inspectSyntax(checker, file, production ? ring : 'fixture', emit)
    }
    for (const { specifier, runtime, mode, node } of file.imports) {
      // The entire portable subgraph, including type and re-export edges, stays
      // inside core for every resolution condition. Reject unknown edges too.
      if (
        path.startsWith(compilerCore) &&
        (!specifier.startsWith('.') ||
          platforms.some(
            (platform) =>
              !project
                .resolve(file, specifier, platform, mode)
                ?.path.startsWith(compilerCore)
          ))
      )
        emit(path, 'compiler-portability', specifier)
      if (production && path.startsWith(compilerTool)) {
        const target = specifier.startsWith('.')
          ? join(dirname(path), specifier)
          : byName.get(packageName(specifier))?.dir
        if (target && (target + '/').startsWith(cli))
          emit(path, 'compiler-direction', specifier)
      }
      if (legacy(specifier)) emit(path, 'legacy', specifier)
      if (
        (ring === 'devtools' || /^(?:ci|repo|devtools)\//.test(path)) &&
        !test.test(path) &&
        !allowsToolInput(path, specifier)
      )
        emit(path, 'tool-input', specifier)
      if (!production || ring === 'devtools') continue
      if (ring === 'contracts' && runtime && !ast.isDeclarationFile)
        emit(path, 'contracts-runtime', specifier)
      const resolved = new Set<Source>()
      for (const condition of platforms) {
        const target = project.resolve(file, specifier, condition, mode)
        if (target) resolved.add(target)
      }
      const physical = specifier.startsWith('.') && join(dirname(path), specifier)
      const fallback = physical ? find(physical) : byName.get(packageName(specifier))
      const targets = new Set([...resolved].map((target) => target.pkg))
      if (fallback) targets.add(fallback)
      for (const target of targets) {
        if (pkg.dir === 'packages/ui' && target.dir.startsWith('code/'))
          emit(path, 'legacy-target', specifier + ' → ' + target.dir)
        if (pkg !== target && !allowsPackage(ring, owner(target)))
          emit(path, 'ring', specifier + ' → ' + owner(target))
      }
      for (const target of resolved) {
        if (pkg !== target.pkg) continue
        if (isModel.test(path) && !isModel.test(target.path) && owner(pkg) !== 'core')
          emit(path, 'model', target.path)
        if (ring === 'ui' && uiLayer(path) >= 0 && uiLayer(target.path) > uiLayer(path))
          emit(path, 'ui-direction', target.path)
      }
      // Relative edges in a pre-manifest source or a declaration need the
      // same direction and model rules as resolved workspace edges.
      if (
        physical &&
        fallback === pkg &&
        !resolved.size &&
        isModel.test(path) &&
        owner(pkg) === 'ui' &&
        !/\.model(?:\.d)?(?:\.[cm]?[jt]s)?$/.test(physical)
      )
        emit(path, 'model', physical)
      if (
        physical &&
        fallback === pkg &&
        (ast.isDeclarationFile || !resolved.size) &&
        ring === 'ui' &&
        uiLayer(path) >= 0 &&
        uiLayer(physical) > uiLayer(path)
      )
        emit(path, 'ui-direction', physical)
      if (targets.size) continue
      const lazy =
        ts.isCallExpression(node.parent) &&
        (node.parent.expression.kind === ts.SyntaxKind.ImportKeyword ||
          Boolean(ts.findAncestor(node, ts.isFunctionLike)))
      if (
        !allowsExternal(
          projectedIntegration.get(path) ?? ring,
          specifier,
          path,
          native.has(file) ||
            authored.native.has(file) ||
            (!authored.files.has(path) && /\.native\.d\.[cm]?ts$/.test(path)),
          lazy
        )
      )
        emit(path, 'dependency', specifier)
    }
  }

  const sources = new Set(project.files.map((file) => file.path))
  for (const file of project.files) inspectFile(file)
  const portable = paths.filter(
    (path) => path.startsWith(compilerCore) && /\.[cm]?tsx?$/.test(path)
  )
  const external = { name: '', dir: '', manifest: {} }
  for (const path of paths) {
    if (!/\.[cm]?[jt]sx?$/.test(path) || sources.has(path)) continue
    const pkg = find(path)
    // Until the public facade moves, the pure sources have no separate npm
    // identity. Apply the same core rules before the package merger.
    if (pkg && pending.includes(pkg) && path.startsWith('packages/core/src/')) {
      const file = parseFile(root, external, path)
      inspectSyntax(undefined, file, 'core', emit)
      for (const { specifier } of file.imports) {
        if (
          !specifier.startsWith('.') ||
          !join(dirname(path), specifier).startsWith('packages/core/src/')
        )
          emit(path, 'dependency', specifier)
      }
      continue
    }
    const declaration = /\.d\.[cm]?ts$/.test(path)
    const library =
      pkg && !test.test(path) && !/(?:^|\/)(?:scripts|examples?)\/|\.config\./.test(path)
    if (
      library &&
      declaration &&
      (['@thestralui/core', '@thestralui/contracts'].includes(pkg.name) ||
        (pkg.dir === 'packages/ui' && isModel.test(path)))
    )
      portable.push(path)
    // Include aliases, generated declarations, entry shims and consumers outside src.
    const ast = ui.files.get(path)
    const file =
      library && ast
        ? { pkg, path, ast, imports: collectImports(ast) }
        : (authored.files.get(path) ?? parseFile(root, library ? pkg : external, path))
    inspectFile(file)
  }
  for (const [path, ast] of ui.declarations) {
    inspectFile({ path, pkg: find(path)!, ast, imports: collectImports(ast) }, true)
  }
  for (const pkg of packages) {
    if (
      ['core', 'contracts'].includes(owner(pkg)) &&
      pkg.dir.startsWith('packages/') &&
      !portable.some((path) => path.startsWith(pkg.dir + '/'))
    ) {
      emit(pkg.dir, 'declarations', 'No emitted declarations found')
    }
  }
  if (portable.length) compilePortable(root, portable, emit)
  const inputs = paths.filter(
    (path) =>
      (/^packages\/(core|contracts)\/src\/.*\.[cm]?tsx?$/.test(path) ||
        (path.startsWith('packages/ui/src/') && isModel.test(path))) &&
      !/\.d\.[cm]?ts$/.test(path) &&
      !test.test(path)
  )
  if (inputs.length) emitPortable(root, inputs, emit)
  return Object.fromEntries(
    Object.entries(findings).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  )
}

type Counts = Record<string, number>

export function compare(actual: Counts, baseline: Counts) {
  const differences: string[] = []
  for (const [key, value] of Object.entries(baseline)) {
    if (!Number.isSafeInteger(value) || value < 1)
      differences.push('invalid count for ' + key)
  }
  for (const key of new Set([...Object.keys(actual), ...Object.keys(baseline)])) {
    const delta = (actual[key] ?? 0) - (baseline[key] ?? 0)
    if (delta !== 0)
      differences.push((delta > 0 ? 'new' : 'stale') + ' ×' + Math.abs(delta) + ' ' + key)
  }
  return differences
}

// Like .github/, ci/ is an allowed root with fixed paths read by the CI Engine.
// Missing policy files are errors independent of the shrinking violation baseline.
export function checkPolicyRoot(paths: string[]) {
  const files = new Set(paths)
  return ciRoot
    .filter((path) => !files.has(path))
    .map((path) => 'CI Engine policy file must remain at ' + path)
}

export function repoPaths(root: string) {
  return (
    execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    })
      .split('\0')
      // The index still names unstaged deletions. Compare their absent findings
      // with the baseline, just like deletions already staged for commit.
      .filter((path) => path && lstatSync(join(root, path), { throwIfNoEntry: false }))
  )
}

if (import.meta.main) {
  const root = process.cwd()
  const baseline = JSON.parse(
    readFileSync(join(import.meta.dir, 'baseline.json'), 'utf8')
  )
  const paths = repoPaths(root)
  const findings = inspect(root, paths)
  const differences = [...checkPolicyRoot(paths), ...compare(findings, baseline)]
  if (differences.length) {
    console.error(differences.join('\n'))
    process.exitCode = 1
  } else {
    console.log(
      'Ring boundaries verified against ' +
        Object.keys(findings).length +
        ' outstanding entries.'
    )
  }
}
