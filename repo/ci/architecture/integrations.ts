import { dirname, join } from 'node:path'
import type { Source, Workspace } from '../../../ci/probes/architecture/project'
import { parseFile } from './declarations'

// Retain ownership checks for new folders even if their manifest is missing.
export function integrationOwners(paths: string[], packages: Workspace[]): Workspace[] {
  const dirs = new Set<string>()
  for (const path of paths) {
    const dir = path.match(/^packages\/integrations\/[^/]+\/[^/]+(?=\/)/)?.[0]
    if (dir && !packages.some((pkg) => pkg.dir === dir)) dirs.add(dir)
  }
  return [...dirs].map((dir) => ({
    dir,
    name: '@thestralui/' + dir.split('/').at(-1),
    manifest: {},
  }))
}

// Entry points for normal workspaces come from their exports map. For a
// directory outside discovery, also check its unreferenced roots and variants.
export function integrationGraph(root: string, paths: string[], packages: Workspace[]) {
  const files = new Map<string, Source>()
  if (!packages.length) return { files, native: new Set<Source>() }
  for (const path of paths) {
    if (!path.startsWith('packages/integrations/') || !/\.[cm]?[jt]sx?$/.test(path))
      continue
    const pkg = packages.find((pkg) => path.startsWith(pkg.dir + '/'))
    if (pkg) files.set(path, parseFile(root, pkg, path))
  }
  const byStem = new Map<string, Source>()
  const stem = (path: string) => path.replace(/(?:\.d)?\.[cm]?[jt]sx?$/, '')
  for (const file of files.values()) byStem.set(stem(file.path), file)
  const native = new Set<Source>()
  const other = new Set<Source>()
  const referenced = new Set<Source>()
  function resolve(file: Source, name: string, suffixes: string[]) {
    if (!name.startsWith('.')) return
    const base = stem(join(dirname(file.path), name))
    for (const path of [base, join(base, 'index')]) {
      for (const suffix of suffixes) {
        const target = byStem.get(path + suffix)
        if (target && target.pkg === file.pkg) return target
      }
    }
  }
  const graphs = [
    ['.ios', '.native', ''],
    ['.android', '.native', ''],
    ['.native', ''],
    ['.web', ''],
    [''],
  ]
  for (const file of files.values()) {
    for (const edge of file.imports) {
      for (const suffixes of graphs) {
        const target = resolve(file, edge.specifier, suffixes)
        if (target) referenced.add(target)
      }
    }
  }
  for (const suffixes of graphs) {
    const graph = suffixes.includes('.native') ? native : other
    const reached = new Set<Source>()
    for (const file of files.values()) {
      const path = stem(file.path)
      const variant = path.match(/\.(native|ios|android|web)$/)?.[0]
      if (variant && !suffixes.includes(variant)) continue
      if (!referenced.has(file) || path.endsWith('/index')) reached.add(file)
    }
    for (const file of reached) {
      graph.add(file)
      for (const edge of file.imports) {
        const target = resolve(file, edge.specifier, suffixes)
        if (target) reached.add(target)
      }
    }
  }
  for (const file of other) native.delete(file)
  return { files, native }
}
