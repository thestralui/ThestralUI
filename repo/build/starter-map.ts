import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { discoverWorkspaces } from './workspaces'

const starters = {
  remix: '@thestralui/remix-starter',
  'expo-next': 'expo-next-starter',
}

// Standalone monorepo starters have a separate installation and lockfile.
// Only their external workspace dependencies come from the release family.
export function starterMap(root: string) {
  const packages = discoverWorkspaces(root, { includeStandalone: true })
  const byName = new Map(packages.map((pkg) => [pkg.name, pkg]))
  const manifests: Record<string, string> = {}
  const templates: Record<
    string,
    { dir: string; workspaceDirs?: string[]; patches?: string[] }
  > = {}
  for (const [id, name] of Object.entries(starters)) {
    const app = byName.get(name)
    if (!app) throw Error('Missing starter workspace ' + name)
    const nested = app.manifest.workspaces ? discoverWorkspaces(app.root) : []
    const local = new Set(nested.map((pkg) => pkg.name))
    for (const { manifest } of [app, ...nested]) {
      for (const field of [
        'dependencies',
        'devDependencies',
        'peerDependencies',
        'optionalDependencies',
      ]) {
        for (const [dep, spec] of Object.entries(manifest[field] ?? {})) {
          if (spec !== 'workspace:*' || local.has(dep)) continue
          const pkg = byName.get(dep)
          if (pkg?.lane !== 'regular') throw Error('Missing release workspace ' + dep)
          manifests[dep] = pkg.relativeDir + '/package.json'
        }
      }
    }
    const patches = Object.values<string>(app.manifest.patchedDependencies ?? {})
    for (const file of patches) {
      if (!existsSync(join(root, file))) throw Error('Missing starter patch ' + file)
    }
    templates[id] = {
      dir: app.relativeDir,
      workspaceDirs: nested.length ? nested.map((pkg) => pkg.relativeDir) : undefined,
      patches: patches.length ? patches : undefined,
    }
  }
  return { templates, manifests }
}

// The package builder bundles this JSON into the CLI and prunes the input from dist.
if (import.meta.main) {
  const map = starterMap(join(import.meta.dirname, '../..'))
  mkdirSync('dist', { recursive: true })
  writeFileSync('dist/starter-map.json', JSON.stringify(map))
}
