import type { Finding, Project, Source } from './project'

// Tarjan's components identify every cyclic edge. A new edge inside an already
// baselined component still needs its own allowance.
function cyclicEdges(graph: Map<Source, Set<Source>>) {
  const index = new Map<Source, number>()
  const low = new Map<Source, number>()
  const stack: Source[] = []
  const active = new Set<Source>()
  const result: [Source, Source][] = []
  function visit(file: Source) {
    index.set(file, index.size)
    low.set(file, index.get(file)!)
    stack.push(file)
    active.add(file)
    for (const next of graph.get(file) ?? []) {
      if (!index.has(next)) {
        visit(next)
        low.set(file, Math.min(low.get(file)!, low.get(next)!))
      } else if (active.has(next)) {
        low.set(file, Math.min(low.get(file)!, index.get(next)!))
      }
    }
    if (low.get(file) !== index.get(file)) return
    const component = new Set<Source>()
    let member: Source
    do {
      member = stack.pop()!
      active.delete(member)
      component.add(member)
    } while (member !== file)
    for (const from of component) {
      for (const to of graph.get(from) ?? []) {
        if (component.has(to)) result.push([from, to])
      }
    }
  }
  for (const file of graph.keys()) if (!index.has(file)) visit(file)
  return result
}

export function checkCycles(project: Project): Finding[] {
  const platforms = new Map<string, string[]>()
  for (const platform of ['web', 'ios', 'android'] as const) {
    const graph = new Map<Source, Set<Source>>()
    for (const file of project.files) {
      const targets = new Set<Source>()
      for (const edge of file.imports) {
        if (!edge.runtime) continue
        const target = project.resolve(file, edge.specifier, platform, edge.mode)
        if (target) targets.add(target)
      }
      graph.set(file, targets)
    }
    for (const [from, to] of cyclicEdges(graph)) {
      const key = from.path + '\0' + to.path
      const targets = platforms.get(key) ?? []
      targets.push(platform)
      platforms.set(key, targets)
    }
  }
  return Array.from(platforms, ([edge, targets]) => {
    const [path, to] = edge.split('\0')
    return {
      id: 'S-16',
      path,
      detail: `runtime cycle (${targets.join(', ')}): imports ${to}`,
      reason: `The runtime dependency on ${to} participates in the existing ${targets.join('/')} cycle. Extract the shared contract before removing this edge.`,
    }
  })
}
