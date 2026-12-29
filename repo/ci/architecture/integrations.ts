import { dirname, join } from 'node:path'
import type { Source, Workspace } from '../../../ci/probes/architecture/project'
import projections from '../../build/integration-sources.json'
import { parseFile } from './declarations'

// Until the public route switch, one integration can supply several packages.
// A generated file (including its declarations) still belongs to the vendor
// that supplied it. The authored graph is checked independently of rebinding.
export const projectedIntegration = new Map<string, string>()
for (const [source, outputs] of Object.entries(projections.integrations)) {
  const ring = 'integrations/' + source.split('/').slice(0, 2).join('/')
  for (const output of [outputs].flat()) {
    const path = 'code/' + output
    projectedIntegration.set(path, ring)
    if (/\/src\/.*\.tsx?$/.test(path)) {
      projectedIntegration.set(
        path.replace('/src/', '/types/').replace(/\.tsx?$/, '.d.ts'),
        ring
      )
    }
  }
}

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

// Before each integration has its own exports map, the projection inputs
// are entry points. Follow variant resolution inside the authored graph too,
// including helpers which are never emitted at their own package-local path.
export function integrationGraph(root: string, paths: string[], packages: Workspace[]) {
  const files = new Map<string, Source>()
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
      const key = file.path.slice('packages/integrations/'.length)
      if (
        !referenced.has(file) ||
        Object.hasOwn(projections.integrations, key) ||
        path.endsWith('/index')
      )
        reached.add(file)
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
