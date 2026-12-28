import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, posix, relative } from 'node:path'
import ts from 'typescript-ast'

export type Platform = 'web' | 'native' | 'ios' | 'android'
export interface Finding {
  id: `S-${10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18}`
  path: string
  detail: string
  reason: string
  line?: number
}
export interface Workspace {
  name: string
  dir: string
  manifest: Record<string, any>
}
export interface ImportEdge {
  specifier: string
  runtime: boolean
  mode: 'import' | 'require'
  node: ts.StringLiteralLike
}
export interface Source {
  path: string
  ast: ts.SourceFile
  pkg: Workspace
  imports: ImportEdge[]
}
export interface Project {
  root: string
  files: Source[]
  packages: Workspace[]
  checker: ts.TypeChecker
  resolve(
    file: Source,
    specifier: string,
    platform?: Platform,
    mode?: ImportEdge['mode']
  ): Source | undefined
}

function collectImports(ast: ts.SourceFile) {
  const imports: ImportEdge[] = []
  function add(
    node: ts.Node | undefined,
    runtime: boolean,
    mode: ImportEdge['mode'] = 'import'
  ) {
    if (node && ts.isStringLiteralLike(node))
      imports.push({ specifier: node.text, runtime, mode, node })
  }
  function visit(n: ts.Node) {
    if (ts.isImportDeclaration(n)) {
      const clause = n.importClause
      const bindings = clause?.namedBindings
      const inlineTypes =
        !clause?.name &&
        bindings &&
        ts.isNamedImports(bindings) &&
        bindings.elements.length > 0 &&
        bindings.elements.every((e) => e.isTypeOnly)
      add(n.moduleSpecifier, !clause?.isTypeOnly && !inlineTypes)
    } else if (ts.isExportDeclaration(n)) {
      const bindings = n.exportClause
      const inlineTypes =
        bindings &&
        ts.isNamedExports(bindings) &&
        bindings.elements.length > 0 &&
        bindings.elements.every((e) => e.isTypeOnly)
      add(n.moduleSpecifier, !n.isTypeOnly && !inlineTypes)
    } else if (
      ts.isCallExpression(n) &&
      (n.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(n.expression) && n.expression.text === 'require'))
    ) {
      add(n.arguments[0], true, ts.isIdentifier(n.expression) ? 'require' : 'import')
    } else if (
      ts.isImportEqualsDeclaration(n) &&
      ts.isExternalModuleReference(n.moduleReference)
    ) {
      add(n.moduleReference.expression, !n.isTypeOnly, 'require')
    } else if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument)) {
      add(n.argument.literal, false)
    }
    ts.forEachChild(n, visit)
  }
  visit(ast)
  return imports
}

// Resolve the runtime condition in package.json order, including a more-specific
// null subpath that blocks a broader wildcard export.
export function exportEntry(exports: unknown, subpath: string) {
  let target = exports
  let wildcard = ''
  if (
    target &&
    typeof target === 'object' &&
    !Array.isArray(target) &&
    Object.keys(target).some((k) => k.startsWith('.'))
  ) {
    const entries = target as Record<string, unknown>
    if (subpath in entries) target = entries[subpath]
    else {
      const matches = Object.keys(entries)
        .filter((k) => {
          if (!k.includes('*')) return false
          const [head, tail] = k.split('*')
          return (
            subpath.startsWith(head) &&
            subpath.endsWith(tail) &&
            subpath.length > head.length + tail.length
          )
        })
        .sort((a, b) => b.indexOf('*') - a.indexOf('*') || b.length - a.length)
      if (!matches.length) return undefined
      const [head, tail] = matches[0].split('*')
      wildcard = subpath.slice(head.length, subpath.length - tail.length)
      target = entries[matches[0]]
    }
  } else if (subpath !== '.') return undefined
  return { target, wildcard }
}

export function exportTarget(
  exports: unknown,
  subpath: string,
  platform: Platform,
  mode: ImportEdge['mode'] = 'import'
): string | undefined {
  const entry = exportEntry(exports, subpath)
  if (!entry) return undefined
  const { target, wildcard } = entry
  const conditions = new Set([
    platform === 'web' ? 'browser' : 'react-native',
    mode,
    ...(mode === 'import' ? ['module'] : []),
    'default',
  ])
  function select(value: unknown): string | null | undefined {
    if (value === null) return null
    if (typeof value === 'string') return value.replaceAll('*', () => wildcard)
    if (value && typeof value === 'object') {
      for (const [key, branch] of Object.entries(value)) {
        if (Array.isArray(value) || conditions.has(key)) {
          const match = select(branch)
          if (match !== undefined) return match
        }
      }
    }
  }
  return select(target) ?? undefined
}

const extensions = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs']
const extension = /\.[cm]?[jt]sx?$/

function walk(root: string, dir: string, file: (path: string) => void) {
  for (const item of readdirSync(join(root, dir), { withFileTypes: true })) {
    if (
      item.name.startsWith('.') ||
      ['node_modules', 'dist', 'Pods', 'target'].includes(item.name)
    )
      continue
    const path = posix.join(dir, item.name)
    if (item.isDirectory()) walk(root, path, file)
    else if (item.isFile()) file(path)
  }
}

export function loadProject(root: string): Project {
  const readJson = (path: string) => JSON.parse(readFileSync(join(root, path), 'utf8'))
  const patterns: string[] = readJson('package.json').workspaces
  const manifests = new Set<string>()
  for (const pattern of patterns) {
    const dir = pattern.replace(/^\.\//, '').split(/\/[*?{[]/)[0]
    if (!existsSync(join(root, dir))) continue
    const glob = new Bun.Glob(pattern.replace(/^\.\//, '') + '/package.json')
    if (glob.match(dir + '/package.json')) {
      if (existsSync(join(root, dir, 'package.json')))
        manifests.add(dir + '/package.json')
    } else {
      walk(root, dir, (path) => {
        if (path.endsWith('/package.json') && glob.match(path)) manifests.add(path)
      })
    }
  }
  const packages: Workspace[] = []
  const files: Source[] = []
  const byName = new Map<string, Workspace>()
  const byPath = new Map<string, Source>()
  for (const path of [...manifests].sort()) {
    const manifest = readJson(path)
    if (!manifest.name) continue
    const dir = posix.dirname(path)
    const pkg = { name: manifest.name, dir, manifest }
    if (byName.has(pkg.name)) throw Error(`Duplicate workspace ${pkg.name}: ${dir}`)
    byName.set(pkg.name, pkg)
    packages.push(pkg)
    const sourceDir = dir + '/src'
    if (!existsSync(join(root, sourceDir))) continue
    const names: string[] = []
    walk(root, sourceDir, (name) => {
      if (extension.test(name) && !/\.d\.[cm]?ts$/.test(name)) names.push(name)
    })
    for (const name of names.sort()) {
      const absolute = join(root, name)
      const ast = ts.createSourceFile(
        absolute,
        readFileSync(absolute, 'utf8'),
        ts.ScriptTarget.Latest,
        true
      )
      const source = { path: name, ast, pkg, imports: collectImports(ast) }
      files.push(source)
      byPath.set(name, source)
    }
  }
  if (!files.length) throw Error('No workspace source files found')

  function findSource(path: string, platform: Platform) {
    const base = path.replace(extension, '')
    const suffixes =
      platform === 'ios' || platform === 'android' ? [platform, 'native'] : [platform]
    for (const candidate of [base, posix.join(base, 'index')]) {
      for (const suffix of [...suffixes.map((s) => '.' + s), '']) {
        for (const ext of extensions) {
          const found = byPath.get(candidate + suffix + ext)
          if (found) return found
        }
      }
    }
  }
  const aliases = new Map<Workspace, ts.CompilerOptions>()
  function resolveAlias(file: Source, specifier: string, platform: Platform) {
    let options = aliases.get(file.pkg)
    if (!options) {
      const config = ts.findConfigFile(
        join(root, file.pkg.dir),
        (path) => !relative(root, path).startsWith('..') && ts.sys.fileExists(path)
      )
      const parsed =
        config &&
        ts.getParsedCommandLineOfConfigFile(
          config,
          {},
          {
            ...ts.sys,
            readDirectory: () => [],
            onUnRecoverableConfigFileDiagnostic: (d) => {
              throw Error(ts.flattenDiagnosticMessageText(d.messageText, '\n'))
            },
          }
        )
      options = parsed ? parsed.options : {}
      aliases.set(file.pkg, options)
    }
    if (
      !Object.keys(options.paths ?? {}).some((key) => {
        const [head, tail] = key.split('*')
        return tail === undefined
          ? specifier === key
          : specifier.startsWith(head) && specifier.endsWith(tail)
      })
    )
      return
    const resolved = ts.resolveModuleName(specifier, file.ast.fileName, options, {
      fileExists: (path) => byPath.has(relative(root, path)),
      readFile: (path) => byPath.get(relative(root, path))?.ast.text,
    }).resolvedModule
    if (resolved) return findSource(relative(root, resolved.resolvedFileName), platform)
  }
  function resolve(
    file: Source,
    specifier: string,
    platform: Platform = 'web',
    mode: ImportEdge['mode'] = 'import'
  ) {
    if (specifier.startsWith('.'))
      return findSource(posix.join(posix.dirname(file.path), specifier), platform)
    const name = specifier
      .split('/')
      .slice(0, specifier.startsWith('@') ? 2 : 1)
      .join('/')
    const pkg = byName.get(name)
    if (!pkg) return resolveAlias(file, specifier, platform)
    const subpath = '.' + specifier.slice(name.length)
    const target = exportTarget(pkg.manifest.exports, subpath, platform, mode)
    if (target) {
      // thestralui-build emits native variants even when the source file is shared.
      const source = target.replace(/^\.\/dist\/(?:esm|cjs)\//, 'src/')
      const found = findSource(posix.join(pkg.dir, source), platform)
      if (found) return found
      if (source !== target && /\.native\.[cm]?js$/.test(source)) {
        return findSource(
          posix.join(pkg.dir, source.replace(/\.native(?=\.)/, '')),
          platform
        )
      }
    }
    if (subpath === '.')
      return findSource(posix.join(pkg.dir, pkg.manifest.source ?? 'src/index'), platform)
    return findSource(posix.join(pkg.dir, subpath), platform)
  }

  const options: ts.CompilerOptions = {
    allowJs: true,
    noLib: true,
    types: [],
    jsx: ts.JsxEmit.Preserve,
  }
  const host = ts.createCompilerHost(options)
  host.getSourceFile = (absolute) => byPath.get(relative(root, absolute))?.ast
  host.resolveModuleNames = (names, absolute) => {
    const file = byPath.get(relative(root, absolute))
    return names.map((name) => {
      const target = file && resolve(file, name)
      return target ? { resolvedFileName: target.ast.fileName } : undefined
    })
  }
  const program = ts.createProgram(
    files.map((file) => file.ast.fileName),
    options,
    host
  )
  return { root, packages, files, resolve, checker: program.getTypeChecker() }
}
