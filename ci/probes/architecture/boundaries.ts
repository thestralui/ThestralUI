import { posix } from 'node:path'
import ts from 'typescript-ast'
import { exportEntry, type Finding, type Project, type Workspace } from './project'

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
  /(?:^code\/(?:tests|test-app(?:-go)?)(?:\/|$)|\/(?:[^/]+-tests?|test-design-system)$)/

function layer(pkg: Workspace) {
  if (testWorkspace.test(pkg.dir) || toolPackages.has(pkg.name)) return 4
  if (pkg.name === 'thestralui' || pkg.name === '@thestralui/ui') return 3
  if (pkg.dir.startsWith('code/ui/') || componentPackages.has(pkg.name)) return 2
  if (foundations.has(pkg.name)) return 0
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
  const byDir = [...project.packages].sort((a, b) => b.dir.length - a.dir.length)

  function upward(
    source: Workspace,
    target: Workspace | undefined,
    path: string,
    edge: string
  ) {
    if (target && layer(source) < layer(target)) {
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
