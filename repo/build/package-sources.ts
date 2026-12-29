// Until the public routes switch, the existing packages still ship src, types
// and dist. Keep one editable copy of each rule and project it into the
// package that owns its published path. Do this before discovery by the
// package builder, so source consumers and all emit formats see the same file.
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  watch,
} from 'node:fs'
import { dirname, join, relative } from 'node:path'
import ts from 'typescript-ast'
import { contentInputs, projectContent } from './content/project.ts'
import outputs from './core-sources.json' with { type: 'json' }
import integrations from './integration-sources.json' with { type: 'json' }
import adapters from './platform-sources.json' with { type: 'json' }
import components from './component-sources.json' with { type: 'json' }
import ui from './ui-sources.json' with { type: 'json' }

const root = join(import.meta.dirname, '../..')
const sourceRoot = join(root, 'packages/core/src')
const legacyRoot = join(root, 'code')
const uiRoot = join(root, 'packages/ui/src')
const platformRoot = join(root, 'packages/platforms')
const integrationRoot = join(root, 'packages/integrations')
const toolRoot = join(root, 'devtools')
const contractRoot = join(root, 'packages/contracts/src')
const backing = join(root, 'devtools/compiler/html/nativeBacking.ts')
const paths = new Map(
  Object.entries(outputs).map(([source, output]) => [
    join(sourceRoot, source.replace(/\.tsx?$/, '')),
    output,
  ])
)
const withoutExtension = (file: string) => file.replace(/\.[jt]sx?$/, '')
const packageOf = (path: string) => path.split('/')[0]

function packageImport(from: string, target: string) {
  // These adapters supply the legacy environment and registration bindings.
  if (target === 'style-grammar/runtime/canonicalStates.ts')
    return 'style-grammar/runtime/stateModifiers.ts'
  if (target === 'style-grammar/runtime/tokenTable.ts')
    return 'style-grammar/runtime/tokenCategories.ts'
  if (target === 'style-grammar/runtime/flatScanner.ts')
    return 'style-grammar/runtime/scanFlatValue.ts'
  if (packageOf(from) === packageOf(target)) return target
  if (
    from === 'style-grammar/programs/programHash.ts' &&
    target === 'simple-hash/index.ts'
  )
    return 'style-grammar/programs/hash.ts'
  if (packageOf(from) === 'animation-helpers' && packageOf(target) === 'style-grammar')
    return 'animation-helpers/types.ts'
  throw Error(`No published binding for ${from} → ${target}`)
}

function project(source: string, output: string) {
  let text = readFileSync(source, 'utf8')
  const { importedFiles } = ts.preProcessFile(text, true, true)
  for (const { fileName, pos, end } of importedFiles.reverse()) {
    const dependency = paths.get(join(dirname(source), fileName))
    if (!fileName.startsWith('.') || !dependency)
      throw Error(`Unmapped core import ${source} → ${fileName}`)
    const target = packageImport(output, dependency)
    const path = relative(dirname(output), withoutExtension(target))
    const specifier = path.startsWith('.') ? path : './' + path
    text = text.slice(0, pos + 1) + specifier + text.slice(end + 1)
  }
  return text
}

// Reformat rebased imports in one pass. Content factories preserve their
// package-specific source form, including contextual shorthand types.
type AddSource = (path: string, text: string | Buffer) => void

function projectRules(add: AddSource) {
  const staging = mkdtempSync(join(tmpdir(), 'package-sources-'))
  try {
    const files = new Set<string>()
    function stage(path: string, text: string) {
      if (files.has(path)) throw Error('Duplicate source output ' + path)
      files.add(path)
      mkdirSync(dirname(join(staging, path)), { recursive: true })
      writeFileSync(join(staging, path), text)
    }
    for (const [source, output] of [
      ...Object.entries(outputs).map(([file, output]) => [
        join(sourceRoot, file),
        output,
      ]),
      [join(sourceRoot, 'style/hash.ts'), 'style-grammar/programs/hash.ts'],
      [backing, 'dom/tables/nativeBacking.ts'],
    ]) {
      stage('core/' + output.replace('/', '/src/'), project(source, output))
    }
    projectAdapters(stage, add)
    execFileSync(
      join(root, 'node_modules/.bin/oxfmt'),
      ['-c', join(root, '.oxfmtrc.jsonc'), '.'],
      { cwd: staging }
    )
    for (const path of files) add(path, readFileSync(join(staging, path), 'utf8'))
  } finally {
    rmSync(staging, { recursive: true, force: true })
  }
}

// Subpaths keep their original package identity until the public route switch.
// Most imports are relative in both trees. Cross-package calls are bound to
// the existing entry, including conditional exports and compiler aliases.
type Modules = Record<string, string | string[]>
type Bindings = Record<string, Record<string, string>>
const bindings: Bindings = {
  ...adapters.bindings,
  ...integrations.bindings,
  ...ui.bindings,
  ...components.bindings,
}

function projectAdapters(stage: (path: string, text: string) => void, add: AddSource) {
  const modules = new Map<string, string[]>()
  function register(base: string, entries: Modules) {
    for (const [file, output] of Object.entries(entries)) {
      const source = join(base, file)
      const destinations = [output].flat()
      // Preserve native sources, resources, build scripts and metadata byte for byte.
      if (base === integrationRoot && !/\.tsx?$/.test(file)) {
        const bytes = readFileSync(source)
        for (const path of destinations) add(path, bytes)
      } else {
        modules.set(source, [...(modules.get(source) ?? []), ...destinations])
      }
    }
  }
  register(contractRoot, adapters.contracts)
  register(platformRoot, { ...adapters.platforms, ...ui.platforms })
  register(sourceRoot, integrations.core)
  register(contractRoot, integrations.contracts)
  register(platformRoot, integrations.platforms)
  register(integrationRoot, integrations.integrations)
  register(toolRoot, integrations.devtools)
  for (const [file, output] of Object.entries(ui.contracts)) {
    const source = join(contractRoot, file)
    const previous = modules.get(source)
    if (!previous) throw Error('Unknown UI contract ' + file)
    modules.set(source, previous.concat(output))
  }
  register(uiRoot, ui.modules)
  register(uiRoot, components.modules)
  register(sourceRoot, components.core)
  register(platformRoot, components.platforms)
  register(join(root, 'apps/harness/src/adapters'), components.applications)
  const targets = new Map<string, string[]>()
  for (const [source, dest] of modules) targets.set(withoutExtension(source), dest)
  for (const [source, dest] of paths)
    targets.set(source, ['core/' + dest.replace('/', '/src/')])

  function specifier(source: string, output: string, name: string) {
    const id = relative(join(root, 'packages'), source)
    const binding = bindings[id]?.[name]
    if (binding) return binding
    if (!name.startsWith('.')) return name
    const path = withoutExtension(join(dirname(source), name))
    const candidates = targets.get(path) ?? targets.get(join(path, 'index'))
    const owner = output.split('/').slice(0, 2).join('/') + '/'
    const target = candidates?.find((file) => file.startsWith(owner))
    // A unique, cross-package index has a public package name. Only
    // conditional entries, subpaths and injected dependencies need overrides.
    if (
      !target &&
      candidates?.length === 1 &&
      /\/src\/index\.[jt]sx?$/.test(candidates[0])
    ) {
      const manifest = join(legacyRoot, dirname(candidates[0]), '../package.json')
      return JSON.parse(readFileSync(manifest, 'utf8')).name as string
    }
    if (!target)
      throw Error('No package binding for ' + id + ' → ' + name + ' in ' + output)
    let local = relative(dirname(output), withoutExtension(target))
    if (!name.endsWith('/index') && local.endsWith('/index')) local = local.slice(0, -6)
    return local.startsWith('.') ? local : './' + local
  }

  for (const [source, destinations] of modules) {
    const input = readFileSync(source, 'utf8')
    const imports = /\.[jt]sx?$/.test(source)
      ? ts.preProcessFile(input, true, true).importedFiles.reverse()
      : []
    for (const output of destinations) {
      let text = input
      const origins = new Map<string, string>()
      const shared = new Set<string>()
      for (const { fileName, pos, end } of imports) {
        const next = specifier(source, output, fileName)
        if (source.startsWith(uiRoot + '/') && !next.startsWith('.')) {
          if (origins.has(next) && origins.get(next) !== fileName) shared.add(next)
          origins.set(next, fileName)
        }
        text = text.slice(0, pos + 1) + next + text.slice(end + 1)
      }
      stage(output, shared.size ? groupImports(text, output, shared) : text)
    }
  }
}

// Several UI subpaths can be supplied by a single published entry. Preserve
// type-only imports separately and keep the first occurrence's evaluation order.
export function groupImports(text: string, output: string, shared: Set<string>) {
  if (output.endsWith('.d.ts')) return text
  const ast = ts.createSourceFile(output, text, ts.ScriptTarget.Latest, true)
  const groups = new Map<string, ts.NamedImports[]>()
  for (const node of ast.statements) {
    if (!ts.isImportDeclaration(node) || !ts.isStringLiteral(node.moduleSpecifier))
      continue
    if (!shared.has(node.moduleSpecifier.text)) continue
    const clause = node.importClause
    const names = clause?.namedBindings
    if (!names || !ts.isNamedImports(names) || clause.name) continue
    const key = (clause.isTypeOnly ? 'type:' : '') + node.moduleSpecifier.text
    const group = groups.get(key)
    if (group) group.push(names)
    else groups.set(key, [names])
  }
  const edits: [number, number, string][] = []
  for (const group of groups.values()) {
    if (group.length < 2) continue
    const [first, ...rest] = group
    const list = group.flatMap((item) => item.elements.map((e) => e.getText(ast)))
    edits.push([first.getStart(ast), first.end, '{ ' + list.join(', ') + ' }'])
    for (const item of rest) {
      const statement = item.parent.parent
      edits.push([statement.getStart(ast), statement.end, ''])
    }
  }
  for (const [start, end, value] of edits.sort((a, b) => b[0] - a[0])) {
    text = text.slice(0, start) + value + text.slice(end)
  }
  return text
}

export function preparePackageSources(args: string[] = []) {
  const target = args.find((arg) => !arg.startsWith('--'))
  if (target && !Object.hasOwn(contentInputs, target))
    throw Error('Unknown package ' + target)
  const files = new Map<string, string | Buffer>()
  function add(path: string, text: string | Buffer) {
    if (files.has(path)) throw Error('Duplicate package output ' + path)
    files.set(path, text)
  }

  const addCore = (path: string, text: string) => add('core/' + path, text)
  if (!target) {
    projectRules(add)
  }

  // Keep all generated paths explicit. Never ignore handwritten neighbours.
  if (!target) {
    for (const dir of ['core', 'packages', 'ui']) {
      const ignorePath = join(legacyRoot, dir, '.gitignore')
      const ignore =
        '# Generated by repo/build/package-sources.ts until the public routes switch.\n' +
        [...files.keys()]
          .filter((path) => path.startsWith(dir + '/'))
          .map((path) => path.slice(dir.length + 1))
          .sort()
          .map((path) => '/' + path + '\n')
          .join('')
      if (args.includes('--write-ignore')) writeFileSync(ignorePath, ignore)
      if (readFileSync(ignorePath, 'utf8') !== ignore)
        throw Error('Run bun run prepare:sources --write-ignore')
    }
  }

  // Content outputs are declared by each package's build task. Their root
  // ignore entries also keep the formatter on the authored inputs.
  for (const [name, source] of Object.entries(contentInputs)) {
    if (!target || target === name) projectContent(name, source, addCore)
  }

  for (const [path, text] of files) {
    const dest = join(legacyRoot, path)
    if (existsSync(dest) && readFileSync(dest).equals(Buffer.from(text))) continue
    if (args.includes('--check')) throw Error('Stale package input ' + dest)
    mkdirSync(dirname(dest), { recursive: true })
    writeFileSync(dest, text)
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  preparePackageSources(args)
  if (args.includes('--watch')) {
    for (const dir of [
      sourceRoot,
      contractRoot,
      uiRoot,
      join(platformRoot, 'web/src'),
      join(platformRoot, 'native/src'),
    ])
      watch(dir, { recursive: true }, () => preparePackageSources())
    for (const path of Object.keys(integrations.integrations))
      watch(join(integrationRoot, path), () => preparePackageSources())
    for (const path of Object.keys(integrations.devtools))
      watch(join(toolRoot, path), () => preparePackageSources())
    watch(backing, () => preparePackageSources())
    for (const [name, source] of Object.entries(contentInputs))
      watch(source, { recursive: true }, () => preparePackageSources([name]))
  }
}
