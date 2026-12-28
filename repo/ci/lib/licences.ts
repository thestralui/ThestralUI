import { readFileSync } from 'node:fs'

interface Tooling {
  fixtures: string[]
  packages: string[]
  expressions: string[]
}
interface Policy {
  allowed: string[]
  tooling_only: string[]
  published: Record<string, 'runtime' | 'tooling'>
  choice: Record<string, string>
  conjunction: { expression: string; packages: string[] }
  attribution: Record<string, string>
  lightningcss: Tooling
  sharp: Tooling
  verified_mit: Record<string, string>
}

const policy = Bun.TOML.parse(
  readFileSync(new URL('../../../ci/licences.toml', import.meta.url), 'utf8')
) as Policy

const notices = readFileSync(new URL('../../../LICENSE', import.meta.url), 'utf8')
for (const credit of [
  'caniuse-lite',
  'Alexis Deveria',
  'https://creativecommons.org/licenses/by/4.0/',
  'lightningcss',
  'MPL-2.0',
  'sharp',
  'libvips',
  'LGPL-3.0-or-later',
]) {
  if (!notices.includes(credit)) throw Error('Missing third-party notice: ' + credit)
}

export const toolingOnly = (name: string) => policy.tooling_only.includes(name)

export function packageClass(name: string) {
  const kind = policy.published[name]
  if (kind !== 'runtime' && kind !== 'tooling')
    throw Error('Unclassified published package in ci/licences.toml: ' + name)
  return kind
}

export function toolingLicense(name: string, declaration: unknown, fixture?: string) {
  if (typeof declaration !== 'string' || /\bA?GPL-/i.test(declaration)) return
  for (const tool of [policy.lightningcss, policy.sharp]) {
    if (
      (fixture === undefined || tool.fixtures.includes(fixture)) &&
      tool.packages.includes(name) &&
      tool.expressions.includes(declaration)
    )
      return declaration
  }
}

const allowed = (id: string) =>
  !/^(?:A?GPL|LGPL|MPL)(?:-|$)/i.test(id) && policy.allowed.includes(id)

// Supply evidence only for a missing declaration, never override a conflicting one.
export function verifiedMit(label: string, integrity?: string) {
  if (integrity && policy.verified_mit[label] === integrity) return 'MIT'
}

export function productionLicense(name: string, declaration: unknown) {
  if (typeof declaration !== 'string') return
  if (allowed(declaration)) return declaration
  if (declaration === 'CC-BY-4.0' && policy.attribution[name] === declaration)
    return declaration
  const { conjunction, choice } = policy
  if (
    declaration === conjunction.expression &&
    conjunction.packages.includes(name) &&
    declaration.split(' AND ').every(allowed)
  )
    return declaration

  // Accept only a simple disjunction of identifiers. A compound alternative
  // such as "MIT AND GPL-3.0-only" cannot be treated as an offer of MIT alone.
  const expression = declaration.replace(/^\(([^()]+)\)$/, '$1')
  const selected = choice[name]
  if (
    selected &&
    allowed(selected) &&
    /^[\w.-]+(?: OR [\w.-]+)+$/.test(expression) &&
    expression.split(' OR ').includes(selected)
  )
    return selected
}

export function fixtureTooling(
  fixture: string,
  name: string,
  version: string,
  expression: string,
  distribution?: string
) {
  const archive = name.split('/').at(-1) + '-' + version + '.tgz'
  if (distribution !== 'https://registry.npmjs.org/' + name + '/-/' + archive)
    return false
  return Boolean(toolingLicense(name, expression, fixture))
}

// Keep one shortest path to each component in the supplied graph.
export function runtimePaths(roots: string[], edges: ReadonlyMap<string, string[]>) {
  const paths = new Map(roots.map((root) => [root, root]))
  for (const [key, path] of paths) {
    const children = edges.get(key)
    if (!children) throw Error('Incomplete runtime dependency graph: ' + path)
    for (const child of children)
      if (!paths.has(child)) paths.set(child, path + ' -> ' + child)
  }
  return paths
}
