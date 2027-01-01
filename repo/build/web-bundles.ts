// Keep a single mutable owner for every host. Browser entry points request the
// straight-line assignments they can observe, including transitive references
// through the host implementation. Everything else runs in normal setup order.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, relative, resolve } from 'node:path'
import { build, type BuildOptions, type Plugin } from 'esbuild'
import ts from 'typescript-api'
import { TraceMap, decodedMappings, encodedMappings } from '@jridgewell/trace-mapping'

const root = process.cwd()
const dist = resolve(root, 'dist/esm')
const setup = resolve(dist, 'setup')
const requireFrom = createRequire(resolve(root, 'package.json'))
const read = (file: string) => readFileSync(file, 'utf8')
const json = (file: string) => JSON.parse(read(file))
const quote = (value: string) => JSON.stringify(value)
const relativeImport = (from: string, to: string) =>
  './' + relative(dirname(from), to).replaceAll('\\', '/')
const parse = (file: string) =>
  ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
const generated = new Map<string, string>()
const manifest = json(resolve(root, 'package.json'))
const entryFiles = [
  ...new Set(
    Object.values(manifest.exports as Record<string, string | { browser?: string }>)
      .map((target) => (typeof target === 'string' ? target : target?.browser))
      .filter((target): target is string => !!target && /\.m?js$/.test(target))
      .map((file) => resolve(root, file))
  ),
]
type Slot = {
  id: number
  key: string
  setter: string
  receiver: string
  provider: string
  value: string
}
type Request = { entry: string; name: string; slots: Set<number>; actions: string[] }
const slots: Slot[] = []
const analyze = new Map<string, string>()
let firstInstaller = true
const runtime = resolve(setup, 'runtime.mjs')
const selection = resolve(dist, 'selected')
const request = resolve(setup, 'request.mjs')
const originals = new Map<string, string>()

function runtimeFile(id: string) {
  if (id.startsWith('.')) return resolve(setup, id)
  const [, pkg, key] = /^(@thestralui\/[^/]+)\/(.+)$/.exec(id) ?? []
  if (!pkg) throw Error('Unexpected host module ' + id)
  const file = requireFrom.resolve(pkg + '/package.json')
  const map = json(file).exports
  const entry = map['./' + key] ?? map['./*']
  return resolve(dirname(file), (entry.browser ?? entry).replace('*', key))
}

// A setter is present only if the receiving package proved the body is a
// sequence of plain module-local assignments. Preserve complex calls verbatim.
function inspect(file: string, name: string) {
  const source = parse(file),
    imports = new Map<string, { id: string; member: string }>()
  const keep: string[] = []
  const statements: string[] = []
  let body: ts.Block | undefined
  for (const node of source.statements) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const id = node.moduleSpecifier.text
      const bindings = node.importClause?.namedBindings
      if (bindings && ts.isNamespaceImport(bindings))
        imports.set(bindings.name.text, { id, member: '' })
      if (bindings && ts.isNamedImports(bindings))
        for (const spec of bindings.elements)
          imports.set(spec.name.text, {
            id,
            member: (spec.propertyName ?? spec.name).text,
          })
    } else if (ts.isFunctionDeclaration(node) && node.name?.text === name)
      body = node.body
    else if (ts.isExpressionStatement(node) && ts.isStringLiteral(node.expression))
      keep.push(node.getText(source))
  }
  if (!body) throw Error('Missing setup ' + name)
  function assignment(stmt: ts.Statement) {
    if (!ts.isExpressionStatement(stmt) || !ts.isCallExpression(stmt.expression)) return
    const call = stmt.expression
    if (!ts.isIdentifier(call.expression) || call.arguments.length !== 1) return
    const target = imports.get(call.expression.text),
      arg = call.arguments[0]
    if (!target?.member.startsWith('bind') || !ts.isObjectLiteralExpression(arg)) return
    const receiver = runtimeFile(target.id)
    const text = analyze.get(receiver) ?? read(receiver)
    const plan: Slot[] = []
    for (const prop of arg.properties) {
      if (
        !(ts.isPropertyAssignment(prop) || ts.isShorthandPropertyAssignment(prop)) ||
        !ts.isIdentifier(prop.name)
      )
        return
      const key = prop.name.text,
        setter = '__' + target.member + '_' + key
      if (!text.includes('function ' + setter + '(') || !text.includes('let ' + key))
        return
      const value = ts.isShorthandPropertyAssignment(prop) ? prop.name : prop.initializer
      let provider = ''
      let member: string
      if (ts.isPropertyAccessExpression(value) && ts.isIdentifier(value.expression)) {
        const imported = imports.get(value.expression.text)
        if (!imported || imported.member) return
        provider = imported.id
        member = value.name.text
      } else if (ts.isIdentifier(value)) {
        const imported = imports.get(value.text)
        if (!imported?.member) return
        provider = imported.id
        member = imported.member
      } else if (
        ts.isArrowFunction(value) &&
        !value.parameters.length &&
        !value.getText(source).includes('this')
      ) {
        member = value.getText(source)
      } else return
      plan.push({
        id: slots.length + plan.length,
        key,
        setter,
        receiver: target.id,
        provider,
        value: member,
      })
    }
    let linked = text
    for (const slot of plan) {
      const id = slot.id
      const init = slot.provider ? '__host' + id : slot.value
      const location = new RegExp('\\blet ' + slot.key + '(?:\\s*=\\s*[^;]+)?;')
      if (!location.test(linked)) return
      const host = slot.provider
        ? 'import { ' +
          slot.value +
          ' as ' +
          init +
          ' } from ' +
          quote(runtimeFile(slot.provider)) +
          ';\n'
        : ''
      linked =
        host +
        'import { mark as __slot' +
        id +
        ' } from "slot:' +
        id +
        '";\n' +
        linked.replace(
          location,
          'let ' + slot.key + ' = /* @__PURE__ */ __slot' + id + '(' + init + ');'
        )
    }
    slots.push(...plan)
    analyze.set(receiver, linked)
    return true
  }
  for (const stmt of body.statements)
    if (!assignment(stmt)) statements.push(stmt.getText(source))
  const selected = resolve(selection, relative(dist, file))
  const bodyText = statements.join('\n')
  for (const [local, { id, member }] of imports) {
    if (!new RegExp('\\b' + local + '\\b').test(bodyText)) continue
    const binding = member ? '{' + member + ' as ' + local + '}' : '* as ' + local
    const ref = id.startsWith('.') ? relativeImport(selected, runtimeFile(id)) : id
    keep.push('import ' + binding + ' from ' + quote(ref))
  }
  if (firstInstaller)
    keep.push(
      'import { installRequested } from ' + quote(relativeImport(selected, request))
    )
  keep.push(
    'export function ' +
      name +
      '() {\n' +
      (firstInstaller ? 'installRequested()\n' : '') +
      bodyText +
      '\n}'
  )
  firstInstaller = false
  generated.set(selected, keep.join('\n'))
  analyze.set(
    file,
    source.text.slice(0, body.getStart()) +
      '{' +
      bodyText +
      '}' +
      source.text.slice(body.end)
  )
}
const runtimeSource = read(runtime)
for (const node of parse(runtime).statements) {
  if (!ts.isImportDeclaration(node) || !ts.isStringLiteral(node.moduleSpecifier)) continue
  const ref = node.moduleSpecifier.text
  const imported = node.importClause?.namedBindings
  if (!ref.startsWith('./') || !imported || !ts.isNamedImports(imported)) continue
  for (const spec of imported.elements) {
    if (!/^install\w*Bindings$/.test(spec.name.text)) continue
    inspect(resolve(setup, ref), spec.name.text)
    const code = generated.get(runtime) ?? runtimeSource
    generated.set(
      runtime,
      code.replace(quote(ref), quote('#assembly/setup/' + ref.slice(2, -4)))
    )
  }
}
if (!slots.length) throw Error('No browser hosts found')
const records: Request[] = []
const plugin: Plugin = {
  name: 'host-reachability',
  setup(b) {
    b.onLoad({ filter: /\.m?js$/ }, ({ path }) => {
      const contents = analyze.get(path)
      if (contents !== undefined) return { contents }
    })
    b.onResolve({ filter: /^(slot|subject):/ }, ({ path }) => ({
      path: path.split(':')[1],
      namespace: path.split(':')[0],
    }))
    b.onLoad({ filter: /.*/, namespace: 'slot' }, () => ({
      contents: 'export function mark(value){return arguments.length===1?value:null}',
    }))
    b.onLoad({ filter: /.*/, namespace: 'subject' }, ({ path }) => {
      const { entry, name } = records[Number(path)]
      return { contents: 'export {' + name + '} from ' + quote(entry), resolveDir: root }
    })
    b.onResolve({ filter: /^[a-z@]/ }, ({ path }) =>
      /^@?thestralui(?:\/|$)/.test(path) ? undefined : { path, external: true }
    )
  },
}
const opts: BuildOptions = {
  logLevel: 'error',
  bundle: true,
  write: false,
  metafile: true,
  format: 'esm',
  platform: 'browser',
  outdir: 'out',
  plugins: [plugin],
  define: {
    // Retain readers on both sides of development guards. The destination
    // application's bundler selects its own environment after installation.
    'process.env.NODE_ENV': '__buildMode',
    'process.env.THESTRALUI_TARGET': '"web"',
  },
}
const list = await build({ ...opts, entryPoints: entryFiles, splitting: true })
for (const output of Object.values(list.metafile!.outputs)) {
  if (!output.entryPoint) continue
  const entry = resolve(root, output.entryPoint)
  const code = read(entry)
  if (code.trim().match(/^export \* from ["']#runtime\/entries\/[^"']+["'];?$/)) continue
  for (const name of output.exports) {
    if (name.startsWith('__bind')) throw Error('Internal host surfaced on ' + entry)
    records.push({ entry, name, slots: new Set(), actions: [] })
  }
}
// Separate entry graphs avoid making every binding in a shared chunk mandatory.
for (let start = 0; start < records.length; start += 128) {
  const entryPoints = Object.fromEntries(
    records
      .slice(start, start + 128)
      .map((_, i) => ['entry' + i, 'subject:' + (start + i)])
  )
  const output = await build({ ...opts, entryPoints })
  for (const file of Object.values(output.metafile!.outputs)) {
    if (!file.entryPoint) continue
    const subject = records[Number(file.entryPoint.slice(8))]
    for (const [path, row] of Object.entries(file.inputs))
      if (path.startsWith('slot:') && row.bytesInOutput)
        subject.slots.add(Number(path.slice(5)))
  }
}
const required = new Set<number>()
for (const record of records) {
  if (
    (record.entry.endsWith('/entries/index.mjs') ||
      record.entry.endsWith('/entries/styling.mjs')) &&
    [
      'createThestralUI',
      'installThestralUIConfig',
      'ThestralUIProvider',
      'Text',
      'View',
      'styled',
    ].includes(record.name)
  )
    for (const id of record.slots) required.add(id)
  for (const id of record.slots) if (slots[id].key === record.name) required.add(id)
}
// Environmental flags and standalone command/preference subscriptions
// belong to setup even when they have only one hook or primitive reader.
for (const record of records)
  for (const id of record.slots) {
    const field = slots[id]
    if (
      field.receiver.endsWith('/runtime/environment') ||
      (record.slots.size === 1 && field.key.startsWith('observe'))
    )
      required.add(id)
  }
// The shared responder, direction, focus and form services operate across
// control boundaries. View key handling activates with its readers.
for (const { id, key, receiver } of slots) {
  if (
    receiver.endsWith('/runtime/overlay/focus') ||
    [
      'useResponderEvents',
      'useDefaultDirection',
      'flushSync',
      'useEscapeKeydown',
      'ThestralUIProvider',
      'activeElement',
      'focusFocusable',
      'hasForm',
      'restoreChecked',
    ].includes(key)
  )
    required.add(id)
  if (key === 'webPressKeys' || key === 'afterNextPaint') required.delete(id)
}
const groups = new Map<string, Slot[]>()
for (const slot of slots) {
  const key = required.has(slot.id)
    ? 'base'
    : records.flatMap((r, i) => (r.slots.has(slot.id) ? [i] : [])).join(',')
  if (!key) continue
  if (!groups.has(key)) groups.set(key, [])
  groups.get(key)!.push(slot)
}
let sequence = 0
const hostSource: string[] = []
// A direct ring import does not traverse a component entry. The styling
// setup functions supply those consumers with the complete browser host.
const stylingSetup = records.filter(
  ({ entry, name }) =>
    entry.endsWith('/entries/styling.mjs') &&
    (name === 'createThestralUI' || name === 'installThestralUIConfig')
)
for (const [key, fields] of groups) {
  const fn = key === 'base' ? 'base' : 'h' + sequence++
  const calls: string[] = []
  for (const field of fields) {
    const { id, setter, receiver, provider, value } = field
    hostSource.push('import { ' + setter + ' as s' + id + ' } from ' + quote(receiver))
    if (provider)
      hostSource.push('import { ' + value + ' as p' + id + ' } from ' + quote(provider))
    calls.push('s' + id + '(' + (provider ? 'p' + id : value) + ')')
  }
  hostSource.push('export function ' + fn + '() {\n' + calls.join('\n') + '\n}')
  if (key !== 'base') {
    for (const i of key.split(',')) records[Number(i)].actions.push(fn)
    for (const setup of stylingSetup)
      if (!setup.actions.includes(fn)) setup.actions.push(fn)
  }
}
hostSource.push(`
import { installRequestedHosts } from "./host-requests.mjs"
export { request } from "./host-requests.mjs"
export function installRequested() {
  base()
  installRequestedHosts()
}
`)
generated.set(request, hostSource.join('\n'))
for (const entry of entryFiles) {
  const classes = new Map<string, { actions: string; names: string[] }>()
  const raw = read(entry)
  for (const record of records) {
    if (
      record.entry !== entry ||
      !record.actions.length ||
      [...record.slots].some((id) => slots[id].key === record.name)
    )
      continue
    // Keep related bindings (Button, ButtonFrame, ...) together. Sharing an
    // activation module across unrelated families lets an unused export change
    // both evaluation order and the minifier's choice of identifiers.
    const actions = record.actions.join(',')
    const [family] = record.name.split(/(?=[A-Z])/, 1)
    const key = family + ':' + actions
    if (!classes.has(key)) classes.set(key, { actions, names: [] })
    classes.get(key)!.names.push(record.name)
  }
  if (!classes.size) continue
  const name =
    'entries/' +
    entry
      .split('/entries/')
      .pop()!
      .replace(/\.m?js$/, '.origin')
  const origin = resolve(dist, name + '.mjs')
  const browser = resolve(selection, name + '.mjs')
  const directive = raw.match(/^['"]use client['"];?/)?.[0] ?? ''
  const source = quote(relativeImport(browser, origin))
  const barrel = [directive, 'export * from ' + source]
  for (const { actions, names } of classes.values()) {
    const file = browser.replace(/\.origin\.mjs$/, '.' + sequence++ + '.mjs')
    const code = [
      directive,
      'import { request,' + actions + ' } from ' + quote(relativeImport(file, request)),
      'import { ' + names.map((n, i) => n + ' as v' + i).join(',') + ' } from ' + source,
      'request([' + actions + '])',
    ]
    names.forEach((n, i) => code.push('export const ' + n + ' = v' + i))
    generated.set(file, code.join('\n'))
    barrel.push(
      'export { ' + names.join(',') + ' } from ' + quote(relativeImport(browser, file))
    )
  }
  originals.set(entry, origin)
  generated.set(entry, directive + '\nexport * from ' + quote('#assembly/' + name))
  generated.set(browser, barrel.join('\n'))
}
// Entry-to-entry re-exports must share the same underlying live binding. They
// should never traverse another activation module from an original module.
for (const [entry, origin] of originals) {
  const source = read(entry)
    .replace(/(from |import )(["'])(\.[^"']+)\2/g, (_, prefix, _delimiter, ref) => {
      const resolved = resolve(dirname(entry), ref)
      return prefix + quote(relativeImport(origin, originals.get(resolved) ?? resolved))
    })
    .replace(
      /(\/\/# sourceMappingURL=)([^\n]+)/g,
      (_, prefix, ref) => prefix + relativeImport(origin, resolve(dirname(entry), ref))
    )
  generated.set(origin, source)
}
// An import substitution changes no lines. Shift any trailing columns on
// that line, retaining the original paths and sources in the published map.
for (const [before, after] of [...originals, [runtime, runtime] as const]) {
  const source = read(before)
  const mapName = source.match(/\/\/# sourceMappingURL=([^\n]+)/)?.[1]
  if (!mapName) continue
  const file = resolve(dirname(before), mapName)
  const map = json(file)
  const mappings = decodedMappings(new TraceMap(map))
  const input = source.split('\n')
  const output = generated.get(after)!.split('\n')
  for (const [line, positions] of mappings.entries()) {
    if (!input[line] || !output[line] || input[line] === output[line]) continue
    const delta = output[line].length - input[line].length
    if (!delta) continue
    const last = input[line].lastIndexOf('"')
    for (const position of positions) if (position[0] >= last) position[0] += delta
  }
  map.mappings = encodedMappings(new TraceMap({ ...map, mappings }))
  generated.set(file, JSON.stringify(map))
}
// Replace complete files, publishing the redirecting entries only after
// their targets exist. The package lock owns both the draft and the report.
const report = process.env.THESTRALUI_BUILD_OUTPUTS
const entries = new Set([runtime, ...originals.keys()])
function publish(file: string) {
  mkdirSync(dirname(file), { recursive: true })
  const target = report ? report + '.tmp' : file
  writeFileSync(target, generated.get(file)! + '\n')
  if (target !== file) renameSync(target, file)
}
for (const file of generated.keys()) if (!entries.has(file)) publish(file)
for (const file of entries) publish(file)
if (report) writeFileSync(report, JSON.stringify([...generated.keys()]))
console.log(
  'Browser host selection',
  records.length,
  slots.length,
  groups.size,
  generated.size
)
