import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import {
  childNode,
  childNodes,
  identifierName,
  literalValue,
  parseModuleAst,
  resolvedModuleId,
  unwrapExpression,
  type AppliedLoweredModule,
  type AstNode,
  type SourceEdit,
} from '../../index'
import { applySourceEdits } from '../../adapters/source-edits'

interface Imported {
  from: string
  name: string | null
}

// Setup imports the published web entries. Consult the installed package's
// browser condition, including the rings' subpath wildcard, in that same tree.
function browserFile(request: string, importer: string): string | undefined {
  if (request.startsWith('.')) {
    const path = resolve(dirname(importer), request)
    return existsSync(path) ? path : undefined
  }
  const match = /^(thestralui|@thestralui\/[^/]+)(?:\/(.+))?$/.exec(request)
  if (!match) return
  const from = createRequire(importer)
  let manifest: string
  try {
    manifest = from.resolve(match[1] + '/package.json')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'MODULE_NOT_FOUND') return
    throw error
  }
  const routes = from(manifest).exports
  if (!routes) return
  const key = match[2] ? './' + match[2] : '.'
  const entry = Object.hasOwn(routes, key) ? routes[key] : routes['./*']
  const browser = typeof entry === 'string' ? entry : entry?.browser
  if (typeof browser === 'string') {
    const path = resolve(dirname(manifest), browser.replace('*', match[2]))
    return existsSync(path) ? path : undefined
  }
}

function nameOf(node: AstNode, key: string) {
  return identifierName(childNode(node, key))
}

function inspect(file: string) {
  const source = readFileSync(file, 'utf8')
  const module = parseModuleAst(source, file)
  const imports = new Map<string, Imported>()
  const functions = new Map<string, AstNode>()
  const slots = new Map<string, AstNode>()
  for (const statement of childNodes(module, 'body')) {
    const node =
      statement.type === 'ExportNamedDeclaration'
        ? childNode(statement, 'declaration')
        : statement
    if (!node) continue
    if (node.type === 'ImportDeclaration') {
      const from = literalValue(childNode(node, 'source'))
      if (typeof from !== 'string') continue
      for (const spec of childNodes(node, 'specifiers')) {
        const local = nameOf(spec, 'local')
        if (!local || spec.type === 'ImportDefaultSpecifier') continue
        imports.set(local, { from, name: nameOf(spec, 'imported') })
      }
    } else if (node.type === 'FunctionDeclaration') {
      const name = nameOf(node, 'id')
      if (name) functions.set(name, node)
    } else if (node.type === 'VariableDeclaration' && node.kind === 'let') {
      for (const local of childNodes(node, 'declarations')) {
        const name = nameOf(local, 'id')
        if (name) slots.set(name, local)
      }
    }
  }
  return { imports, functions, slots, source, edits: [] as SourceEdit[] }
}

type Module = ReturnType<typeof inspect>

function statements(fn: AstNode) {
  return childNodes(childNode(fn, 'body')!, 'body').filter(
    (node) => node.type !== 'EmptyStatement'
  )
}

// Only link plain writes to module locals. Setters that call a function
// or mix in other work must still execute during setup.
function assignments(
  fn: AstNode | undefined,
  owner?: Module
): [string, string | null][] | undefined {
  if (!fn || childNodes(fn, 'params').length !== 1) return
  const param = identifierName(childNodes(fn, 'params')[0])
  if (!param) return
  const body = statements(fn)
  const pairs: [string, string][] = []
  for (const statement of body) {
    const expr = childNode(statement, 'expression')
    const assign = expr && unwrapExpression(expr)
    if (owner && assign?.type === 'CallExpression') {
      const setter = nameOf(assign, 'callee')
      const args = childNodes(assign, 'arguments')
      if (!setter?.startsWith('__bind') || args.length !== 1) return
      const value = args[0]
      const key = nameOf(value, 'property')
      if (
        value.type !== 'MemberExpression' ||
        value.computed ||
        !key ||
        nameOf(value, 'object') !== param
      )
        return
      const writes = assignments(owner.functions.get(setter))
      if (writes?.length !== 1 || writes[0][1] !== null) return
      const name = writes[0][0]
      if (pairs.some(([local, prop]) => local === name || prop === key)) return
      pairs.push([name, key])
      continue
    }
    if (assign?.type !== 'AssignmentExpression' || assign.operator !== '=') return
    const left = childNode(assign, 'left')!
    const right = childNode(assign, 'right')!
    const name = identifierName(left)
    if (identifierName(right) === param) {
      if (body.length !== 1) return
      if (name) return [[name, null]]
      if (left.type !== 'ObjectPattern') return
      for (const prop of childNodes(left, 'properties')) {
        const key = nameOf(prop, 'key')
        const local = nameOf(prop, 'value')
        if (!key || !local || prop.computed) return
        pairs.push([local, key])
      }
    } else {
      if (
        !name ||
        right.type !== 'MemberExpression' ||
        right.computed ||
        nameOf(right, 'object') !== param
      )
        return
      const key = nameOf(right, 'property')
      if (!key || pairs.some(([local, prop]) => local === name || prop === key)) return
      pairs.push([name, key])
    }
  }
  return pairs
}

function initializer(node: AstNode, owner: Module): Imported | string | undefined {
  if (node.type === 'Identifier') return owner.imports.get(String(node.name))
  if (node.type === 'MemberExpression' && !node.computed) {
    const host = owner.imports.get(nameOf(node, 'object') ?? '')
    if (host && !host.name) return { ...host, name: nameOf(node, 'property') }
  }
  // The web control defaults return constants without closing over a value.
  if (node.type === 'ArrowFunctionExpression' && !childNodes(node, 'params').length) {
    const body = unwrapExpression(childNode(node, 'body')!)
    if (
      body.type === 'Literal' ||
      (body.type === 'ObjectExpression' &&
        childNodes(body, 'properties').every(
          (p) =>
            p.type === 'Property' &&
            !p.computed &&
            childNode(p, 'value')?.type === 'Literal'
        ))
    ) {
      return owner.source.slice(node.start, node.end)
    }
  }
}

function linkCall(
  file: string,
  owner: Module,
  stmt: AstNode,
  open: (path: string) => Module
) {
  const call = childNode(stmt, 'expression')
  if (call?.type !== 'CallExpression' || childNodes(call, 'arguments').length !== 1)
    return
  const binder = owner.imports.get(nameOf(call, 'callee') ?? '')
  if (!binder?.name?.startsWith('bind')) return
  const receiver = browserFile(binder.from, file)
  if (!receiver) return
  const target = open(receiver)
  const slots = assignments(target.functions.get(binder.name), target)
  if (!slots?.length) return
  const arg = childNodes(call, 'arguments')[0]
  const props = childNodes(arg, 'properties')
  if (
    slots[0][1] !== null &&
    (arg.type !== 'ObjectExpression' || props.length !== slots.length)
  )
    return
  const edits: SourceEdit[] = []
  for (const [key, prop] of slots) {
    const local = target.slots.get(key)
    const pair = props.find((p) => !p.computed && nameOf(p, 'key') === prop)
    const value = prop === null ? arg : pair && childNode(pair, 'value')
    if (!local || !value) return
    const host = initializer(value, owner)
    if (!host) return
    const origin = { id: resolvedModuleId(receiver), start: local.start, end: local.end }
    const id = '__host_' + key
    if (typeof host !== 'string') {
      const provider = browserFile(host.from, file)
      if (!provider || !host.name) return
      edits.push({
        start: 0,
        end: 0,
        origin,
        content: `import { ${host.name} as ${id} } from ${JSON.stringify(provider)};\n`,
      })
    }
    edits.push({
      start: local.start,
      end: local.end,
      origin,
      content: key + ' = ' + (typeof host === 'string' ? host : id),
    })
  }
  target.edits.push(...edits)
  owner.edits.push({
    start: stmt.start,
    end: stmt.end,
    content: '',
    origin: { id: resolvedModuleId(file), start: stmt.start, end: stmt.end },
  })
}

/**
 * Link the host selected by setup directly into an island's in-memory graph.
 * The application still owns every installation and all stateful operations.
 * Static imports let the bundler discard providers without any island readers.
 */
export function linkIslandHosts(root: string): Map<string, AppliedLoweredModule> {
  const result = new Map<string, AppliedLoweredModule>()
  const entry = browserFile('thestralui', resolve(root, 'package.json'))
  if (!entry) return result
  const setup = resolve(dirname(entry), '../setup/runtime.mjs')
  if (!existsSync(setup)) return result
  const modules = new Map<string, Module>()
  function open(file: string) {
    if (!modules.has(file)) modules.set(file, inspect(file))
    return modules.get(file)!
  }
  // The browser distribution activates hosts through the selected public
  // exports. Islands project the canonical graph, so only one linker runs.
  function canonical(file: string, specifier: string) {
    const owner = open(file)
    const start = owner.source.indexOf(specifier)
    const end = start + specifier.length
    const source = resolve(
      dirname(setup),
      '..',
      specifier.slice('#assembly/'.length) + '.mjs'
    )
    owner.edits.push({
      start,
      end,
      content: source.replaceAll('\\', '/'),
      origin: { id: resolvedModuleId(file), start, end },
    })
    return source
  }
  const app = open(setup)
  if (app.source.includes('#assembly/')) {
    const manifest = resolve(dirname(entry), '../../../package.json')
    const routes = JSON.parse(readFileSync(manifest, 'utf8')).exports
    for (const key of Object.keys(routes)) {
      const specifier = key === '.' ? 'thestralui' : 'thestralui' + key.slice(1)
      const file = browserFile(specifier, setup)
      if (!file || !/\.m?js$/.test(file) || modules.has(file)) continue
      const alias = readFileSync(file, 'utf8').match(
        /export \* from ["'](#assembly\/[^"']+)["']/
      )?.[1]
      if (alias) canonical(file, alias)
    }
  }
  for (const { name, from } of app.imports.values()) {
    if (!name?.startsWith('install') || !name.endsWith('Bindings')) continue
    const file = from.startsWith('#assembly/')
      ? canonical(setup, from)
      : browserFile(from, setup)
    if (!file) continue
    const owner = open(file)
    const fn = owner.functions.get(name)
    if (!fn) continue
    for (const stmt of statements(fn)) linkCall(file, owner, stmt, open)
  }
  for (const [file, { source, edits }] of modules) {
    if (edits.length)
      result.set(file, applySourceEdits(source, resolvedModuleId(file), edits))
  }
  return result
}
