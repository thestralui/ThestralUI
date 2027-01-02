import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import ts from 'typescript-ast'
import { skinPackagePath, repoRoot } from './config'
import { importLiterals } from './deps'
import type { SkinEntry } from './manifests'

// Several UI subpaths can be supplied by a single published entry. Preserve
// type-only imports separately and keep the first occurrence's evaluation order.
function groupImports(text: string, output: string) {
  const ast = ts.createSourceFile(output, text, ts.ScriptTarget.Latest, true)
  const groups = new Map<string, ts.NamedImports[]>()
  for (const node of ast.statements) {
    if (!ts.isImportDeclaration(node) || !ts.isStringLiteral(node.moduleSpecifier))
      continue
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

const packages = join(repoRoot, 'packages')
const withoutExtension = (file: string) => file.replace(/\.tsx?$/, '')

// Rewrite only the rings that skins can depend on. The umbrella manifest owns
// which of these routes are actually available to an installed consumer.
function publicRoute(target: string) {
  const path = relative(packages, target)
  if (
    path.startsWith('../') ||
    !['.ts', '.tsx', '.d.ts', '/index.ts', '/index.tsx'].some((suffix) =>
      existsSync(target + suffix)
    )
  )
    return
  switch (path) {
    case 'ui/src/components/actions/button/glass-button':
    case 'ui/src/components/surfaces/glass/glass.types':
      return 'thestralui/glass/native-button'
    case 'ui/src/runtime/refs/compose-refs':
      return 'thestralui/hooks'
  }
  if (path.startsWith('ui/src/components/')) return 'thestralui/unstyled'
  if (/^(?:ui\/src\/(?:runtime|styling)|core\/src\/style)\//.test(path))
    return 'thestralui/styling'
}

const localSkinDeclarations = new Map([
  [join(packages, 'ui/src/components/control-text-size'), ['controlTextSize']],
  [
    join(packages, 'ui/src/components/forms/select/select-chevron'),
    ['selectChevron', 'selectChevronInsets'],
  ],
])

function rewrite(entry: SkinEntry, siblings: Map<string, string>, routes: Set<string>) {
  const { file } = entry
  let source = readFileSync(file, 'utf8')
  const imports = importLiterals(source, file)
  for (const literal of imports.reverse()) {
    const spec = literal.text
    const ring = /^@thestralui\/(core|ui)\/(.+)$/.exec(spec)
    const target = withoutExtension(
      ring ? join(packages, ring[1], 'src', ring[2]) : resolve(dirname(file), spec)
    )
    const sibling = siblings.get(target)
    // Keep standalone skin styles in the generated copy. They do not
    // depend on a shared runtime and need no public package exports.
    const local = localSkinDeclarations.get(target)
    if (local) {
      const statement = literal.parent
      const table = readFileSync(target + '.ts', 'utf8')
      const exported = Array.from(
        table.matchAll(/^export (?:const |function )(\w+)/gm),
        ([, name]) => name
      )
      if (
        !ts.isImportDeclaration(statement) ||
        exported.join(',') !== local.join(',') ||
        statement.importClause?.getText().replace(/\s/g, '') !== `{${local.join(',')}}` ||
        importLiterals(table, target + '.ts').length
      ) {
        throw Error(`Expected standalone skin declarations in ${spec}`)
      }
      const declarations = table.replace(/^export (?=const |function )/gm, '')
      source =
        source.slice(0, statement.getStart()) + declarations + source.slice(statement.end)
      continue
    }

    const route = sibling ? './' + sibling : routes.has(spec) ? spec : publicRoute(target)
    if (!route || (!sibling && !routes.has(route)))
      throw Error(`No public registry import for ${file} → ${spec}`)
    source =
      source.slice(0, literal.getStart() + 1) + route + source.slice(literal.end - 1)
  }
  return groupImports(source, file)
}

export function copySkins(entries: SkinEntry[], selected = entries) {
  const { exports } = JSON.parse(readFileSync(skinPackagePath, 'utf8'))
  const routes = new Set([
    'react',
    ...Object.keys(exports).map((key) => 'thestralui' + key.slice(1)),
  ])
  const siblings = new Map(
    entries.map(({ file, base }) => [withoutExtension(file), base])
  )
  const dir = mkdtempSync(join(tmpdir(), 'registry-copies-'))
  const target = ({ base }: SkinEntry) => join(dir, base + '.tsx')
  try {
    for (const entry of selected) {
      writeFileSync(target(entry), rewrite(entry, siblings, routes))
    }
    execFileSync(
      join(repoRoot, 'node_modules/.bin/oxfmt'),
      ['-c', join(repoRoot, '.oxfmtrc.jsonc'), '.'],
      { cwd: dir }
    )
    return selected.map((entry) => ({
      ...entry,
      source: readFileSync(target(entry), 'utf8'),
    }))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
