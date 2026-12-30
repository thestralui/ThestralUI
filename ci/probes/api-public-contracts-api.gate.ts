import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import {
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import postcss from 'postcss'
import selectorParser from 'postcss-selector-parser'
import ts from 'typescript-api'
import type { Violation } from '../../repo/ci/lib/exceptions'
import {
  componentProps,
  declarationEntries,
  declarationOptions,
  withPackedPackages,
  type PackedPackage,
} from './api-public-contracts-declarations'
import type { Gate } from './run'

const reference = 'repo/ci/gates/api'
const releaseHistory = 'devtools/cli/tests/package-migration/release'
type Migration = {
  package: string
  from: string | null
  to: string
  change: string
  note: string
}
type ReleaseLock = {
  declarationsSha256: string
  packages: Record<string, { version: string; sha256: string }>
}
const read = (path: string) => readFileSync(path, 'utf8')
const json = (file: string) => JSON.parse(read(file))
const sha256 = (value: Buffer) => createHash('sha256').update(value).digest('hex')
const reportPath = (name: string) =>
  join(reference, 'reports', name.replace('@', '').replace('/', '--') + '.api')
// Unscoped workspace packages publish under the @thestralui scope, so the
// pinned release may name them that way (repo/release/release-npm-registry.ts).
const sameRelease = (released: string, workspace: string) =>
  released === workspace || released === '@thestralui/' + workspace
const declarationKey = (entry: { subpath: string; conditions: string[] }) =>
  [entry.subpath, ...entry.conditions].join(' ')

function conditions(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (value && typeof value === 'object') return Object.values(value).flatMap(conditions)
  return []
}

function publicSurface(pkg: PackedPackage, compiled?: ts.Program) {
  const manifest = json(join(pkg.packed, 'package.json'))
  const exp: unknown = manifest.exports
  const paths: Record<string, unknown> =
    exp && typeof exp === 'object' && Object.keys(exp).some((k) => k.startsWith('.'))
      ? (exp as Record<string, unknown>)
      : { '.': exp ?? manifest.main ?? 'index.js' }
  const classes = new Set<string>()
  const tokens = new Map<string, string>()
  function tokenTree(node: unknown, path: string) {
    if (!node || typeof node !== 'object') return
    if ('$type' in node && typeof node.$type === 'string') tokens.set(path, node.$type)
    else
      for (const [key, value] of Object.entries(node)) tokenTree(value, path + '.' + key)
  }
  for (const [subpath, value] of Object.entries(paths)) {
    for (const target of new Set(conditions(value))) {
      if (!target.startsWith('./') || target.split('/').includes('..')) continue
      const files = target.includes('*')
        ? [...new Bun.Glob(target).scanSync({ cwd: pkg.packed, onlyFiles: true })]
        : [target]
      for (const file of files) {
        if (file.endsWith('.css')) {
          postcss.parse(read(join(pkg.packed, file))).walkRules((rule) => {
            selectorParser((selectors) => {
              selectors.walkClasses((node) => {
                classes.add(node.value)
              })
            }).processSync(rule.selector)
          })
        } else if (file.endsWith('.json') && /tokens?[^/]*\.json$/.test(subpath)) {
          tokenTree(json(join(pkg.packed, file)), subpath)
        }
      }
    }
  }
  // ThestralUI publishes its token dictionaries as TypeScript objects. Resolve mapped
  // keys and local aliases from the declaration entry shipped to consumers.
  const tokenEntries = declarationEntries(pkg).filter(
    ({ subpath, path }) =>
      (/(?:\/|-)tokens$/.test(subpath) ||
        (pkg.name === '@thestralui/themes' && subpath === '.')) &&
      existsSync(path)
  )
  if (tokenEntries.length) {
    const program =
      compiled ??
      ts.createProgram(
        tokenEntries.map((e) => e.path),
        declarationOptions
      )
    const checker = program.getTypeChecker()
    function visit(type: ts.Type, path: string, seen: Set<ts.Type>) {
      const props =
        type.flags & ts.TypeFlags.Object &&
        !checker.isArrayType(type) &&
        !checker.isTupleType(type)
          ? checker.getPropertiesOfType(type)
          : []
      if (!props.length || seen.has(type)) {
        tokens.set(path, checker.typeToString(checker.getBaseTypeOfLiteralType(type)))
        return
      }
      seen.add(type)
      for (const prop of props) {
        const decl = prop.valueDeclaration ?? prop.declarations?.[0]
        visit(
          decl
            ? checker.getTypeOfSymbolAtLocation(prop, decl)
            : checker.getTypeOfSymbol(prop),
          path + '.' + prop.name,
          seen
        )
      }
      seen.delete(type)
    }
    for (const entry of tokenEntries) {
      for (const [name, s] of symbols(program, checker, entry.path)) {
        if (name !== 'tokens' && name !== 'colorTokens') continue
        const value = target(checker, s)
        if (value.flags & ts.SymbolFlags.Value)
          visit(
            checker.getTypeOfSymbol(value),
            declarationKey(entry) + ' ' + name,
            new Set()
          )
      }
    }
  }
  return { subpaths: new Set(Object.keys(paths)), classes, tokens }
}

function policy(
  old: PackedPackage,
  next: PackedPackage,
  migrations: Migration[],
  violations: Violation[],
  compiled?: ts.Program,
  release = true
) {
  const oldParts = old.version.split('.').map(Number)
  const parts = next.version.split('.').map(Number)
  const advance = Bun.semver.order(next.version, old.version) > 0
  const major = advance && parts[0]! > oldParts[0]!
  const minor = major || (advance && parts[0] === oldParts[0] && parts[1]! > oldParts[1]!)
  function finding(rule: string, change: string, signature = '') {
    violations.push({
      path: next.dir + '/package.json',
      rule,
      snippet: [old.version, next.version, change, signature].join(' '),
      message: next.name + ': ' + change,
    })
  }
  function breaking(change: string, signature = '') {
    const note = migrations.find(
      (m) =>
        m.package === next.name &&
        m.from === old.version &&
        m.to === next.version &&
        m.change === change &&
        typeof m.note === 'string' &&
        m.note.trim()
    )
    if (!major || !note) finding('api-breaking', change, signature)
  }
  function added(change: string) {
    if (!minor) finding('api-addition-version', change)
  }
  // A development checkout may still carry the pinned stable version right
  // after a release. Any API change then fails the version checks below; only
  // the staged release preview needs a version it can publish.
  if (!advance && (release || next.version !== old.version))
    finding(
      'version-advance',
      'Candidate ' + next.version + ' must advance past ' + old.version
    )
  const a = publicSurface(old, compiled)
  const b = publicSurface(next, compiled)
  for (const key of ['subpaths', 'classes'] as const) {
    for (const name of a[key])
      if (!b[key].has(name)) breaking('Removed ' + key + ' ' + name)
    for (const name of b[key]) if (!a[key].has(name)) added('Added ' + key + ' ' + name)
  }
  for (const [name, type] of a.tokens)
    if (b.tokens.get(name) !== type)
      breaking(
        'Changed token ' +
          name +
          ' from ' +
          type +
          ' to ' +
          (b.tokens.get(name) ?? '(removed)')
      )
  for (const name of b.tokens.keys())
    if (!a.tokens.has(name)) added('Added token ' + name)
  return { breaking, added, finding }
}

function withReference<T>(
  inspect: (packages: PackedPackage[], consumer: string) => T,
  repoRoot = process.cwd()
): T {
  const lock: ReleaseLock = json(join(repoRoot, releaseHistory, 'releases.json'))
  const archive = join(repoRoot, releaseHistory, 'release-declarations.tar.gz')
  if (sha256(readFileSync(archive)) !== lock.declarationsSha256)
    throw Error('Release declaration archive digest mismatch')
  const temp = mkdtempSync(join(tmpdir(), 'thestralui-release-api-'))
  const consumer = join(temp, 'previous')
  try {
    mkdirSync(consumer)
    execFileSync('tar', ['-xzf', archive, '-C', consumer])
    const released = Object.entries(lock.packages).map(([name, pin]) => {
      const packed = join(consumer, 'node_modules', name)
      const manifest = json(join(packed, 'package.json'))
      if (manifest.name !== name || manifest.version !== pin.version)
        throw Error('Release pin mismatch for ' + name)
      return { name, version: pin.version, packed, dir: reportPath(name) }
    })
    return inspect(released, consumer)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

function linkExternalModules(
  dir: string,
  from: string,
  internal: Set<string>,
  scope = ''
) {
  if (!existsSync(from)) return
  for (const name of readdirSync(from)) {
    if (name.startsWith('.') || internal.has(scope + name)) continue
    const target = join(dir, name),
      source = join(from, name)
    // A frozen workspace can retain links to packages removed since the last
    // install. They resolve to no module and cannot supply an external type.
    if (!existsSync(source)) continue
    if (!scope && name.startsWith('@')) {
      mkdirSync(target, { recursive: true })
      linkExternalModules(target, source, internal, name + '/')
    } else if (!existsSync(target)) symlinkSync(realpathSync(source), target)
  }
}

// Compare exact staged versions against npm with the complete packed dependency closure.
// Source-tree exceptions cannot authorize a breaking release.
export function verifyReleaseSurfaces(
  candidates: PackedPackage[],
  requested = new Set(candidates.map((p) => p.name)),
  repoRoot = process.cwd()
) {
  const migrations: Migration[] = json(join(repoRoot, releaseHistory, 'migrations.json'))
  withReference((released, previous) => {
    const installed = join(dirname(previous), 'candidate', 'node_modules')
    const staged = candidates.map((pkg) => {
      const packed = join(installed, pkg.name)
      for (const file of new Bun.Glob('**/*.{ts,mts,cts,tsx,json,css}').scanSync({
        cwd: pkg.packed,
        onlyFiles: true,
      })) {
        const to = join(packed, file)
        mkdirSync(dirname(to), { recursive: true })
        copyFileSync(join(pkg.packed, file), to, constants.COPYFILE_FICLONE)
      }
      return { ...pkg, packed }
    })
    const internal = new Set([...released, ...staged].map((p) => p.name))
    for (const dir of [join(previous, 'node_modules'), installed])
      linkExternalModules(dir, join(repoRoot, 'node_modules'), internal)
    const violations = compareContracts(
      released.filter((p) => requested.has(p.name)),
      staged.filter((p) => requested.has(p.name)),
      migrations,
      'release',
      repoRoot
    )
    if (violations.length)
      throw Error(violations.map((v) => v.message ?? v.snippet).join('\n'))
  }, repoRoot)
}

function symbols(program: ts.Program, checker: ts.TypeChecker, path: string) {
  const file =
    program.getSourceFile(path) ??
    (existsSync(path) ? program.getSourceFile(realpathSync(path)) : undefined)
  const module = file && checker.getSymbolAtLocation(file)
  return new Map(
    (module ? checker.getExportsOfModule(module) : []).map((s) => [s.name, s])
  )
}

function target(checker: ts.TypeChecker, s: ts.Symbol) {
  return s.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(s) : s
}

// Compare parsed tokens and tree boundaries, preserving literal contents and
// grammar-sensitive line breaks. JSDoc and other trivia are outside the type contract.
function sameSyntax(a: ts.Node, b: ts.Node): boolean {
  if (a.kind !== b.kind) return false
  const x = a.getChildren().filter((n) => !ts.isJSDoc(n))
  const y = b.getChildren().filter((n) => !ts.isJSDoc(n))
  return (
    x.length === y.length &&
    (x.length ? x.every((n, i) => sameSyntax(n, y[i]!)) : a.getText() === b.getText())
  )
}

// A private field, unique symbol or generic parameter in the same released
// declaration acquires a second nominal identity when loaded at another path.
// Share equivalence only after the declaration AND all referenced bindings match.
function unchangedDeclarations(
  checker: ts.TypeChecker,
  releasePath: (file: string) => string
) {
  interface Pair {
    a: ts.Symbol
    b: ts.Symbol
    edges?: Pair[]
    same?: boolean
  }
  function sameOrigin(a: ts.Symbol, b: ts.Symbol) {
    const file = (s: ts.Symbol) => s.declarations?.[0]?.getSourceFile().fileName
    const name = (s: ts.Symbol) =>
      checker.getFullyQualifiedName(s).replace(/^"[^"]+"\./, '')
    const x = file(a),
      y = file(b)
    return !!x && !!y && releasePath(x) === releasePath(y) && name(a) === name(b)
  }
  const pairs = new Map<ts.Symbol, Map<ts.Symbol, Pair>>()
  function pair(a: ts.Symbol, b: ts.Symbol) {
    let others = pairs.get(a)
    if (!others) pairs.set(a, (others = new Map()))
    let p = others.get(b)
    if (!p) others.set(b, (p = { a, b }))
    return p
  }
  function references(decl: ts.Declaration) {
    const found: { symbol: ts.Symbol; node: ts.Node }[] = []
    function walk(node: ts.Node) {
      if (
        ts.isIdentifier(node) ||
        (ts.isStringLiteral(node) &&
          ts.isLiteralTypeNode(node.parent) &&
          ts.isImportTypeNode(node.parent.parent) &&
          !node.parent.parent.qualifier)
      ) {
        const sym = checker.getSymbolAtLocation(node)
        if (sym) found.push({ symbol: target(checker, sym), node })
      }
      if (ts.isShorthandPropertyAssignment(node)) {
        const value = checker.getShorthandAssignmentValueSymbol(node)
        if (value) found.push({ symbol: target(checker, value), node })
      }
      ts.forEachChild(node, walk)
    }
    walk(decl)
    return found
  }
  // At an instance use, compare the inherited members with the actual type
  // arguments applied. The open class and its constructor are separate contracts.
  function instanceMembers(a: ts.Type, b: ts.Type, found: Set<Pair>) {
    if (
      !a.getSymbol() ||
      !b.getSymbol() ||
      !sameOrigin(a.getSymbol()!, b.getSymbol()!) ||
      checker.getIndexInfosOfType(a).length ||
      checker.getIndexInfosOfType(b).length ||
      a.getCallSignatures().length ||
      b.getCallSignatures().length ||
      a.getConstructSignatures().length ||
      b.getConstructSignatures().length
    )
      return false
    const simpleClass = (t: ts.Type) => {
      const decl = t.getSymbol()?.declarations?.find(ts.isClassDeclaration)
      return decl && !decl.typeParameters?.length && !decl.heritageClauses?.length
    }
    if (
      !(simpleClass(a) && simpleClass(b)) &&
      !(checker.isTypeAssignableTo(a, b) && checker.isTypeAssignableTo(b, a))
    )
      return false
    const members = a.getProperties()
    if (members.length !== b.getProperties().length) return false
    const edges: Pair[] = []
    for (const member of members) {
      const next = b.getProperty(member.name)
      if (
        !next ||
        (member.flags & ts.SymbolFlags.Optional) !==
          (next.flags & ts.SymbolFlags.Optional)
      )
        return false
      const decl = member.declarations?.[0],
        other = next.declarations?.[0]
      if (
        !decl ||
        !other ||
        decl.kind !== other.kind ||
        ts.getCombinedModifierFlags(decl) !== ts.getCombinedModifierFlags(other)
      )
        return false
      // The checker resolves a substituted getter or field at this instantiation.
      if (
        member.declarations?.length === 1 &&
        next.declarations?.length === 1 &&
        (ts.isGetAccessorDeclaration(decl) ||
          ts.isPropertyDeclaration(decl) ||
          ts.isPropertySignature(decl)) &&
        checker.getTypeOfSymbol(member) === checker.getTypeOfSymbol(next)
      )
        continue
      edges.push(pair(member, next))
    }
    for (const edge of edges) found.add(edge)
    return true
  }
  function instanceUse(node: ts.Node) {
    const parent = node.parent
    if (
      (ts.isTypeReferenceNode(parent) && parent.typeName === node) ||
      (ts.isExpressionWithTypeArguments(parent) && parent.expression === node) ||
      (ts.isImportTypeNode(parent) && parent.qualifier === node && !parent.isTypeOf)
    )
      return checker.getTypeAtLocation(parent)
  }
  function edges(p: Pair) {
    const a = p.a.declarations
    const b = p.b.declarations
    if (!a?.length || !b || a.length !== b.length) return false
    const found = new Set<Pair>()
    for (let i = 0; i < a.length; i++) {
      const left = a[i]!,
        right = b[i]!
      if (left.kind !== right.kind) return false
      if (
        (ts.isClassDeclaration(left) ||
          (ts.isVariableDeclaration(left) &&
            left.type &&
            ts.isTypeOperatorNode(left.type) &&
            left.type.operator === ts.SyntaxKind.UniqueKeyword)) &&
        !sameOrigin(p.a, p.b)
      )
        return false
      if (left.getText() !== right.getText() && !sameSyntax(left, right)) {
        if (
          a.length === 1 &&
          ts.isVariableDeclaration(left) &&
          ts.isVariableDeclaration(right)
        ) {
          const value = checker.getTypeOfSymbol(p.a)
          if (!(value.flags & ts.TypeFlags.Any) && value === checker.getTypeOfSymbol(p.b))
            continue
        }
        // TypeScript can erase an alias edit (e.g. Node | never). Keep the
        // resolved target's declaration graph, including its nominal origin.
        if (
          !ts.isTypeAliasDeclaration(left) ||
          !ts.isTypeAliasDeclaration(right) ||
          left.typeParameters?.length ||
          right.typeParameters?.length
        )
          return false
        const x = checker.getTypeFromTypeNode(left.type),
          y = checker.getTypeFromTypeNode(right.type)
        const xs = x.getSymbol(),
          ys = y.getSymbol()
        if (
          !xs ||
          !ys ||
          !x.isClassOrInterface() ||
          !y.isClassOrInterface() ||
          x !== checker.getDeclaredTypeOfSymbol(xs) ||
          y !== checker.getDeclaredTypeOfSymbol(ys)
        )
          return false
        found.add(pair(xs, ys))
        continue
      }
      const x = references(left),
        y = references(right)
      if (x.length !== y.length) return false
      for (let j = 0; j < x.length; j++) {
        const old = x[j]!,
          next = y[j]!
        if (old.symbol === next.symbol) continue
        const oldClass = old.symbol.declarations?.find(ts.isClassDeclaration)
        const nextClass = next.symbol.declarations?.find(ts.isClassDeclaration)
        if (oldClass && nextClass && oldClass.getText() !== nextClass.getText()) {
          const oldType = instanceUse(old.node),
            nextType = instanceUse(next.node)
          if (oldType && nextType && instanceMembers(oldType, nextType, found)) continue
        }
        found.add(pair(old.symbol, next.symbol))
      }
    }
    p.edges = [...found]
    return true
  }
  // The referenced pairs of two textually equal declarations, or undefined when they differ.
  const referencedPairs = (a: ts.Symbol, b: ts.Symbol) => {
    const p = pair(a, b)
    return p.edges || edges(p) ? p.edges!.map(({ a, b }) => [a, b] as const) : undefined
  }
  const unchanged = (a: ts.Symbol, b: ts.Symbol) => {
    const root = pair(a, b)
    const seen = new Set<Pair>()
    const stack = [root]
    while (stack.length) {
      const p = stack.pop()!
      if (p.a === p.b || p.same === true || seen.has(p)) continue
      if (p.same === false || (!p.edges && !edges(p))) {
        p.same = false
        root.same = false
        return false
      }
      seen.add(p)
      for (const next of p.edges!) stack.push(next)
    }
    for (const p of seen) p.same = true
    return true
  }
  return Object.assign(unchanged, { referencedPairs })
}

type ReportRow = { label: string; signature?: string; prefix?: string }

function sameReportSyntax(saved: string, current: string, prefix = '') {
  const parse = (name: string, text: string) =>
    ts.createSourceFile(
      name,
      prefix + text,
      {
        languageVersion: ts.ScriptTarget.Latest,
        jsDocParsingMode: ts.JSDocParsingMode.ParseNone,
      },
      true
    )
  const left = parse('saved.d.ts', saved),
    right = parse('current.d.ts', current)
  const options = { noLib: true, noResolve: true, types: [] }
  const host = ts.createCompilerHost(options)
  host.getSourceFile = (name) =>
    name === left.fileName ? left : name === right.fileName ? right : undefined
  if (
    ts
      .createProgram([left.fileName, right.fileName], options, host)
      .getSyntacticDiagnostics().length
  )
    return false
  return sameSyntax(left, right)
}

function matchesReport(rows: ReportRow[], reviewed: string) {
  let pos = 0
  for (const [i, row] of rows.entries()) {
    if (!reviewed.startsWith(row.label, pos)) return false
    pos += row.label.length
    if (row.signature !== undefined) {
      if (reviewed.startsWith(row.signature + '\n', pos)) pos += row.signature.length
      else {
        // A multiline template or comment may itself contain the next binding label.
        const boundary = rows[i + 1] && '\n' + rows[i + 1]!.label
        let end = boundary ? reviewed.indexOf(boundary, pos) : reviewed.length - 1
        while (
          end >= pos &&
          !sameReportSyntax(reviewed.slice(pos, end), row.signature, row.prefix)
        )
          end = boundary ? reviewed.indexOf(boundary, end + 1) : -1
        if (end < pos) return false
        pos = end
      }
    }
    if (reviewed[pos++] !== '\n') return false
  }
  return pos === reviewed.length
}

function apiReport(
  pkg: PackedPackage,
  entries: ReturnType<typeof declarationEntries>,
  program: ts.Program,
  checker: ts.TypeChecker,
  cache: Map<ts.Symbol, string>
) {
  const rows: ReportRow[] = [{ label: '# ' + pkg.name }, { label: '' }]
  const seen = new Set<string>()
  for (const entry of [...entries].sort((a, b) =>
    declarationKey(a).localeCompare(declarationKey(b), 'en')
  )) {
    const file = relative(pkg.packed, entry.path)
    rows.push({ label: '[' + declarationKey(entry) + '] ' + file })
    if (seen.has(file)) continue
    seen.add(file)
    const bindings = symbols(program, checker, entry.path)
    for (const name of [...bindings.keys()].sort()) {
      const sym = target(checker, bindings.get(name)!)
      const decl = sym.valueDeclaration ?? sym.declarations?.[0]
      let signature = cache.get(sym)
      if (signature === undefined) {
        if (decl?.getSourceFile().isDeclarationFile)
          signature = (sym.declarations ?? []).map((d) => d.getText()).join('\n')
        else if (decl)
          signature = checker.typeToString(
            checker.getTypeOfSymbolAtLocation(sym, decl),
            decl,
            ts.TypeFormatFlags.NoTruncation
          )
        else signature = '(unresolved)'
        cache.set(sym, signature)
      }
      const prefix =
        decl && !decl.getSourceFile().isDeclarationFile
          ? 'type Signature = '
          : decl && ts.isVariableDeclaration(decl)
            ? 'declare const '
            : ''
      rows.push({ label: name + ' = ', signature, prefix })
    }
  }
  return rows
}

export function compareContracts(
  released: PackedPackage[],
  candidates: PackedPackage[],
  migrations: Migration[],
  mode: boolean | 'release' = false,
  repoRoot = process.cwd()
) {
  const violations: Violation[] = []
  const entries = new Map(
    [...released, ...candidates].map((p) => [p, declarationEntries(p)])
  )
  const files = [
    ...new Set(
      [...entries.values()]
        .flat()
        .map((e) => e.path)
        .filter(existsSync)
        .map((path) => realpathSync(path))
    ),
  ]
  const roots = new Map<string, string>()
  for (const next of candidates) {
    const old = released.find((p) => sameRelease(p.name, next.name))
    if (!old) continue
    const from = realpathSync(next.packed),
      to = realpathSync(old.packed)
    const suffix = '/node_modules/' + next.name
    if (from.endsWith(suffix) && to.endsWith(suffix))
      roots.set(from.slice(0, -next.name.length), to.slice(0, -old.name.length))
    else roots.set(from + '/', to + '/')
  }
  const releasePath = (file: string) => {
    for (const [prefix, old] of roots)
      if (file.startsWith(prefix)) return old + file.slice(prefix.length)
    return file
  }
  const host = ts.createCompilerHost(declarationOptions)
  const cache = ts.createModuleResolutionCache(
    process.cwd(),
    host.getCanonicalFileName,
    declarationOptions
  )
  const imports = new Map<string, (string | undefined)[]>()
  const augmented = new Set<string>()
  const shared = new Map<string, string>()
  host.resolveModuleNameLiterals = (
    names,
    containingFile,
    redirected,
    options,
    source
  ) => {
    const dependencies: (string | undefined)[] = []
    imports.set(containingFile, dependencies)
    return names.map((name) => {
      const resolved = ts.resolveModuleName(
        name.text,
        containingFile,
        options,
        host,
        cache,
        redirected,
        ts.getModeForUsageLocation(source, name, options)
      )
      const mod = resolved.resolvedModule
      dependencies.push(mod?.resolvedFileName)
      if (mod && name.parent && ts.isModuleDeclaration(name.parent))
        augmented.add(mod.resolvedFileName)
      // Equal package versions do not prove equal declarations.
      return mod
        ? {
            ...resolved,
            resolvedModule: {
              ...mod,
              resolvedFileName: shared.get(mod.resolvedFileName) ?? mod.resolvedFileName,
              packageId: undefined,
            },
          }
        : resolved
    })
  }
  const compile = () =>
    ts.createProgram({ rootNames: files, options: declarationOptions, host })
  const packedProgram = compile()
  // Intern only identical external modules whose entire resolved import graph
  // is also identical. A changed peer invalidates every importing module.
  for (const file of packedProgram.getSourceFiles()) {
    const oldPath = releasePath(file.fileName)
    if (oldPath === file.fileName) continue
    const old = packedProgram.getSourceFile(oldPath)
    if (
      old?.text === file.text &&
      file.isDeclarationFile &&
      ts.isExternalModule(file) &&
      !file.referencedFiles.length &&
      !file.typeReferenceDirectives.length &&
      !file.statements.some(ts.isModuleDeclaration) &&
      !augmented.has(oldPath) &&
      !augmented.has(file.fileName)
    )
      shared.set(file.fileName, oldPath)
  }
  let size
  do {
    size = shared.size
    for (const [file, old] of shared) {
      const current = imports.get(file) ?? [],
        prior = imports.get(old) ?? []
      if (
        current.length !== prior.length ||
        current.some(
          (path, i) =>
            !path || !prior[i] || (path !== prior[i] && shared.get(path) !== prior[i])
        )
      )
        shared.delete(file)
    }
  } while (shared.size !== size)
  // A `unique symbol` is nominal per declaration, so any edit to its file would make every type
  // keyed by it incompatible with the released copy. Consumers install one copy: bind a symbol
  // that kept its name to the released declaration. A renamed or removed symbol stays distinct.
  const uniqueSymbols = (file: ts.SourceFile) =>
    file.statements.flatMap((s) => {
      if (!ts.isVariableStatement(s)) return []
      const [decl, ...rest] = s.declarationList.declarations
      const type = decl?.type
      return !rest.length &&
        type &&
        ts.isTypeOperatorNode(type) &&
        type.operator === ts.SyntaxKind.UniqueKeyword &&
        ts.isIdentifier(decl.name) &&
        s.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
        ? [{ name: decl.name.text, start: s.getStart(file), end: s.end }]
        : []
    })
  const aliased = new Map<string, string>()
  for (const file of packedProgram.getSourceFiles()) {
    const oldPath = releasePath(file.fileName)
    const old = oldPath !== file.fileName && packedProgram.getSourceFile(oldPath)
    if (!old || shared.has(file.fileName) || !file.isDeclarationFile) continue
    const released = new Set(uniqueSymbols(old).map((s) => s.name))
    let text = file.text
    for (const s of uniqueSymbols(file).reverse())
      if (released.has(s.name))
        text =
          text.slice(0, s.start) +
          `import { ${s.name} } from ${JSON.stringify(oldPath.replace(/\.d\.[cm]?ts$/, ''))}; export { ${s.name} };` +
          text.slice(s.end)
    if (text !== file.text) aliased.set(file.fileName, text)
  }
  const getSourceFile = host.getSourceFile
  host.getSourceFile = (fileName, version, ...rest) => {
    const text = aliased.get(fileName)
    return text === undefined
      ? getSourceFile(fileName, version, ...rest)
      : ts.createSourceFile(fileName, text, version, true)
  }
  const program = shared.size || aliased.size ? compile() : packedProgram
  const checker = program.getTypeChecker()
  const unchanged = unchangedDeclarations(checker, releasePath)
  const reportCache = new Map<ts.Symbol, string>()
  function compatibleValue(before: ts.Symbol, after: ts.Symbol) {
    const a = checker.getTypeOfSymbol(before),
      b = checker.getTypeOfSymbol(after)
    if (checker.isTypeAssignableTo(b, a)) return true
    // An inferred object literal can carry an independently verified binding
    // alongside a changed member. Check the assignment at each property.
    function literal(symbol: ts.Symbol) {
      const decl = symbol.valueDeclaration
      if (!decl || !ts.isVariableDeclaration(decl) || decl.type) return false
      let value = decl.initializer
      while (
        value &&
        (ts.isSatisfiesExpression(value) || ts.isParenthesizedExpression(value))
      )
        value = value.expression
      return value && ts.isObjectLiteralExpression(value)
    }
    if (
      !literal(before) ||
      !literal(after) ||
      checker.getIndexInfosOfType(a).length ||
      checker.getIndexInfosOfType(b).length
    )
      return false
    function binding(prop: ts.Symbol) {
      const decl = prop.valueDeclaration
      const symbol =
        decl &&
        (ts.isShorthandPropertyAssignment(decl)
          ? checker.getShorthandAssignmentValueSymbol(decl)
          : ts.isPropertyAssignment(decl) && ts.isIdentifier(decl.initializer)
            ? checker.getSymbolAtLocation(decl.initializer)
            : undefined)
      if (!symbol) return
      const value = target(checker, symbol)
      if (checker.getTypeOfSymbol(value) === checker.getTypeOfSymbol(prop)) return value
    }
    return a.getProperties().every((prop) => {
      const next = b.getProperty(prop.name)
      if (
        !next ||
        (!(prop.flags & ts.SymbolFlags.Optional) && next.flags & ts.SymbolFlags.Optional)
      )
        return false
      if (
        checker.isTypeAssignableTo(
          checker.getTypeOfSymbol(next),
          checker.getTypeOfSymbol(prop)
        )
      )
        return true
      const oldValue = binding(prop),
        nextValue = binding(next)
      return !!oldValue && !!nextValue && unchanged(oldValue, nextValue)
    })
  }
  // The released and candidate copies of a generic declaration have distinct type parameters,
  // which TypeScript relates by identity. Wrap each declared type in a nullary generic signature
  // so the relation unifies the parameters. Constraint changes are checked separately below.
  const internal = checker as unknown as {
    createSignature?: (...args: unknown[]) => ts.Signature
    createAnonymousType?: (...args: unknown[]) => ts.Type
  }
  function generic(symbol: ts.Symbol) {
    const type = checker.getDeclaredTypeOfSymbol(symbol)
    const decl = symbol.declarations?.find(
      (d) =>
        ts.isTypeAliasDeclaration(d) ||
        ts.isInterfaceDeclaration(d) ||
        ts.isClassDeclaration(d)
    )
    const params = (decl?.typeParameters ?? []).map((p) =>
      checker.getDeclaredTypeOfSymbol(checker.getSymbolAtLocation(p.name)!)
    )
    if (!params.length) return type
    if (!internal.createSignature || !internal.createAnonymousType)
      throw Error(
        'api-public-contracts-api: this TypeScript no longer exposes createSignature/createAnonymousType'
      )
    const signature = internal.createSignature(
      undefined,
      params,
      undefined,
      [],
      type,
      undefined,
      0,
      0
    )
    return internal.createAnonymousType(undefined, new Map(), [signature], [], [])
  }
  // Two copies of a deferred conditional type are related only by identity, so a declaration
  // whose text is unchanged can fail to relate to itself once a type it references changes. It
  // can only break through those references: it is compatible when each referenced pair is
  // unchanged, equivalent (mutually assignable, i.e. at most optional additions), or again an
  // unchanged text over compatible references. A cycle is assumed compatible while in progress.
  const compatibility = new Map<ts.Symbol, Map<ts.Symbol, boolean>>()
  function equivalent(a: ts.Symbol, b: ts.Symbol) {
    const values = a.flags & ts.SymbolFlags.Value
    if (!!values !== !!(b.flags & ts.SymbolFlags.Value)) return false
    if (!!(a.flags & ts.SymbolFlags.Type) !== !!(b.flags & ts.SymbolFlags.Type))
      return false
    const pairs: [ts.Type, ts.Type][] = []
    if (values) pairs.push([checker.getTypeOfSymbol(a), checker.getTypeOfSymbol(b)])
    if (a.flags & ts.SymbolFlags.Type) pairs.push([generic(a), generic(b)])
    return (
      pairs.every(
        ([x, y]) => checker.isTypeAssignableTo(x, y) && checker.isTypeAssignableTo(y, x)
      ) && !differences(a, b).breaks.size
    )
  }
  function compatible(a: ts.Symbol, b: ts.Symbol): boolean {
    let byB = compatibility.get(a)
    if (!byB) compatibility.set(a, (byB = new Map()))
    const known = byB.get(b)
    if (known !== undefined) return known
    byB.set(b, true)
    const result =
      a === b ||
      unchanged(a, b) ||
      equivalent(a, b) ||
      !!unchanged.referencedPairs(a, b)?.every(([x, y]) => compatible(x, y))
    byB.set(b, result)
    return result
  }
  type Changes = { breaks: Set<string>; optionalProps: Set<string> }
  const pairs = new Map<ts.Symbol, Map<ts.Symbol, Changes>>()
  function properties(types: ts.Type[]) {
    const keys = new Map<string, boolean>()
    for (const type of types.flatMap((t) => (t.isUnion() ? t.types : [t]))) {
      if (!(type.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection))) return
      for (const prop of type.getProperties())
        keys.set(
          prop.name,
          (keys.get(prop.name) ?? true) && !!(prop.flags & ts.SymbolFlags.Optional)
        )
    }
    return keys
  }
  function differences(before: ts.Symbol, after: ts.Symbol) {
    let byAfter = pairs.get(before)
    if (!byAfter) pairs.set(before, (byAfter = new Map()))
    const cached = byAfter.get(after)
    if (cached) return cached
    const changes: Changes = { breaks: new Set(), optionalProps: new Set() }
    byAfter.set(after, changes)
    if (unchanged(before, after)) return changes
    // Assignability is unreliable here (see compatible); key removals are still checked below.
    const inherited = !!unchanged
      .referencedPairs(before, after)
      ?.every(([x, y]) => compatible(x, y))
    function compareProps(oldTypes: ts.Type[], nextTypes: ts.Type[], label: string) {
      if (!oldTypes.length || !nextTypes.length) return
      const old = properties(oldTypes),
        next = properties(nextTypes)
      if (!old || !next) return
      for (const name of old.keys()) if (!next.has(name)) changes.breaks.add(label)
      for (const [name, optional] of next)
        if (optional && !old.has(name)) changes.optionalProps.add(name)
    }
    if (before.flags & ts.SymbolFlags.Value) {
      const beforeDecl = before.valueDeclaration ?? before.declarations?.[0]
      const afterDecl = after.valueDeclaration ?? after.declarations?.[0]
      if (
        !(after.flags & ts.SymbolFlags.Value) ||
        !beforeDecl ||
        !afterDecl ||
        (!inherited && !compatibleValue(before, after))
      )
        changes.breaks.add('Changed value contract')
      if (after.flags & ts.SymbolFlags.Value && beforeDecl && afterDecl)
        compareProps(
          componentProps(checker, before),
          componentProps(checker, after),
          'Changed value contract'
        )
    }
    const typeParameters = (symbol: ts.Symbol) => {
      const decl = symbol.declarations?.find(
        (d) =>
          ts.isTypeAliasDeclaration(d) ||
          ts.isInterfaceDeclaration(d) ||
          ts.isClassDeclaration(d) ||
          ts.isFunctionDeclaration(d)
      )
      return decl?.typeParameters ?? []
    }
    if (
      before.flags & ts.SymbolFlags.Type &&
      (!(after.flags & ts.SymbolFlags.Type) ||
        (!inherited && !checker.isTypeAssignableTo(generic(before), generic(after))))
    )
      changes.breaks.add('Narrowed type')
    if (before.flags & ts.SymbolFlags.Type && after.flags & ts.SymbolFlags.Type)
      compareProps(
        [checker.getDeclaredTypeOfSymbol(before)],
        [checker.getDeclaredTypeOfSymbol(after)],
        'Narrowed type'
      )
    const a = typeParameters(before)
    const b = typeParameters(after)
    if (
      a.length > b.length ||
      a.filter((p) => !p.default).length < b.filter((p) => !p.default).length ||
      a.some((p, i) => {
        const constraint = b[i]?.constraint
        if (!constraint) return false
        const original = checker.getSymbolAtLocation(p.name),
          current = checker.getSymbolAtLocation(b[i]!.name)
        return (
          !(original && current && unchanged(original, current)) &&
          (!p.constraint ||
            !checker.isTypeAssignableTo(
              checker.getTypeFromTypeNode(p.constraint),
              checker.getTypeFromTypeNode(constraint)
            ))
        )
      })
    )
      changes.breaks.add('Narrowed type arguments')
    return changes
  }
  for (const old of released)
    if (!candidates.some((p) => sameRelease(old.name, p.name)))
      violations.push({
        path: reportPath(old.name),
        rule: 'api-package-removed',
        snippet: old.name,
      })
  for (const next of candidates) {
    const nextEntries = entries.get(next)!
    const file = reportPath(next.name)
    const old = released.find((p) => sameRelease(p.name, next.name))
    // An initial release has no previous declarations to compare. Bind it to
    // the exact staged version and review the packed API even in the preview.
    const initial =
      !old &&
      nextEntries.length > 0 &&
      migrations.some(
        (m) =>
          m.package === next.name &&
          m.from === null &&
          m.to === next.version &&
          m.change === 'Initial release' &&
          typeof m.note === 'string' &&
          m.note.trim()
      )
    if (mode !== 'release' || initial) {
      const report = join(repoRoot, file)
      const rows = apiReport(next, nextEntries, program, checker, reportCache)
      if (mode === true)
        writeFileSync(
          report,
          rows.map((row) => row.label + (row.signature ?? '')).join('\n') + '\n'
        )
      else if (!existsSync(report) || !matchesReport(rows, read(report)))
        violations.push({
          path: file,
          rule: 'api-report-drift',
          snippet: next.name,
          message: 'Regenerate and review ' + file,
        })
    }
    for (const entry of nextEntries)
      if (!existsSync(entry.path))
        violations.push({
          path: next.dir + '/package.json',
          rule: 'api-missing-declaration',
          snippet: declarationKey(entry) + ' ' + relative(next.packed, entry.path),
        })
    if (!old) {
      // The release never publishes a skipPublish package (repo/release/release.ts),
      // so no registry release can pin it. Its packed report is still reviewed.
      if (initial || json(join(next.packed, 'package.json')).skipPublish === true)
        continue
      violations.push({
        path: file,
        rule: 'api-release-reference-missing',
        snippet: next.name,
      })
      continue
    }
    const { added, breaking } = policy(
      old,
      next,
      migrations,
      violations,
      program,
      mode === 'release'
    )
    const nextByKey = new Map(nextEntries.map((e) => [declarationKey(e), e]))
    const oldKeys = new Set<string>()
    for (const entry of entries.get(old)!) {
      const key = declarationKey(entry)
      oldKeys.add(key)
      const current = nextByKey.get(key)
      if (!current) {
        breaking('Removed declaration entry ' + key)
        continue
      }
      const before = symbols(program, checker, entry.path)
      const after = symbols(program, checker, current.path)
      for (const [name, s] of before) {
        const n = after.get(name)
        if (!n) breaking('Removed export ' + key + ' ' + name)
        else {
          const original = target(checker, s)
          if (
            original.flags & ts.SymbolFlags.Value &&
            !s.declarations?.some(ts.isTypeOnlyExportDeclaration) &&
            n.declarations?.some(ts.isTypeOnlyExportDeclaration)
          )
            breaking('Export became type-only ' + key + ' ' + name)
          const candidate = target(checker, n)
          const changes = differences(original, candidate)
          for (const prop of changes.optionalProps)
            added('Added optional prop ' + key + ' ' + name + '.' + prop)
          for (const change of changes.breaks) {
            const declarations =
              candidate.declarations?.map((d) => d.getText()).join('\n') ?? ''
            breaking(change + ' ' + key + ' ' + name, sha256(Buffer.from(declarations)))
          }
        }
      }
      for (const name of after.keys())
        if (!before.has(name)) added('Added export ' + key + ' ' + name)
    }
    for (const key of nextByKey.keys())
      if (!oldKeys.has(key)) added('Added declaration entry ' + key)
  }
  return violations
}

export async function runApiGate(updateReports = false) {
  const migrations: Migration[] = json(join(releaseHistory, 'migrations.json'))
  return withPackedPackages(async ({ packages, consumer }) =>
    withReference((released, previous) => {
      linkExternalModules(
        join(previous, 'node_modules'),
        join(consumer, 'node_modules'),
        new Set(packages.map((p) => p.name))
      )
      const violations = compareContracts(released, packages, migrations, updateReports)
      return {
        violations,
        notes: [
          packages.length +
            ' package reports compared with ' +
            released.length +
            ' pinned npm releases',
        ],
      }
    })
  )
}

export default {
  name: 'api-public-contracts-api',
  description:
    'Check packed API reports, prior-release compatibility, migration notes and release versions.',
  run: () => runApiGate(),
} satisfies Gate

if (import.meta.main) {
  if (
    process.argv.length !== 3 ||
    process.argv[2] !== '--write-reports' ||
    'CI' in process.env
  )
    throw Error('Use --write-reports locally to refresh the candidate reports')
  const { notes } = await runApiGate(true)
  console.info(notes.join('\n'))
}
