import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import ts from 'typescript-ast'
import components from '../../repo/build/component-sources.json'
import { groupImports } from '../../repo/build/package-sources'
import ui from '../../repo/build/ui-sources.json'
import { discoverWorkspaces } from '../../repo/build/workspaces'
import { repoRoot } from './config'
import { importLiterals } from './deps'
import type { SkinEntry } from './manifests'

// The package map supplies the published routes until the umbrella gains its
// styling, hooks and glass subpaths. No built or projected files are needed.
const bindings: Record<string, Record<string, string>> = {
  ...ui.bindings,
  ...components.bindings,
}
const packages = join(repoRoot, 'packages')
const withoutExtension = (file: string) => file.replace(/\.tsx?$/, '')

function publicRoutes() {
  const unstyled = readFileSync(join(repoRoot, 'code/ui/ui/src/index.ts'), 'utf8')
  const routes = new Map([['react', 'react']])
  for (const { name, manifest, private: internal } of discoverWorkspaces(repoRoot)) {
    if (internal) continue
    for (const key of Object.keys(manifest.exports ?? {})) {
      const route = name + key.slice(1)
      routes.set(route, route)
    }
  }
  for (const [, name] of unstyled.matchAll(/^export \* from ['"]([^'"]+)['"]/gm)) {
    if (routes.has(name)) routes.set(name, 'thestralui/unstyled')
  }
  return routes
}

function rewrite(
  entry: SkinEntry,
  siblings: Map<string, string>,
  routes: Map<string, string>
) {
  const { file } = entry
  let source = readFileSync(file, 'utf8')
  const imports = importLiterals(source, file)
  const shared = new Set<string>()
  for (const literal of imports.reverse()) {
    const spec = literal.text
    const target = withoutExtension(resolve(dirname(file), spec))
    const sibling = siblings.get(target)
    const binding = bindings[relative(packages, file)]?.[spec] ?? spec
    const route = sibling ? './' + sibling : routes.get(binding)
    if (!route) throw Error(`No public registry import for ${file} → ${spec}`)

    // The size table has no runtime dependencies. Copy its declarations into
    // the skin instead of making the app install a package for two constants.
    if (route.endsWith('/controlTextSize')) {
      const statement = literal.parent
      const table = readFileSync(target + '.ts', 'utf8')
      if (
        !ts.isImportDeclaration(statement) ||
        statement.importClause?.getText().replace(/\s/g, '') !== '{controlTextSize}' ||
        importLiterals(table, target + '.ts').length ||
        !table.includes('export const controlTextSize =')
      ) {
        throw Error('Expected a standalone controlTextSize table')
      }
      source =
        source.slice(0, statement.getStart()) +
        table.replace('export const controlTextSize', 'const controlTextSize') +
        source.slice(statement.end)
      continue
    }

    shared.add(route)
    source =
      source.slice(0, literal.getStart() + 1) + route + source.slice(literal.end - 1)
  }
  return groupImports(source, file, shared)
}

export function copySkins(entries: SkinEntry[], selected = entries) {
  const routes = publicRoutes()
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
