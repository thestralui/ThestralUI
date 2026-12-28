import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import type { Violation } from './exceptions'
import {
  packageClass,
  toolingOnly,
  toolingLicense,
  productionLicense,
  runtimePaths,
  verifiedMit,
} from './licences'
import {
  digest,
  graph,
  packageParts,
  readManifest,
  type BunLock,
} from './production-dependencies'

interface PlatformLicense {
  integrity: string
  license: string | null
}
interface Artifact {
  version: string
  integrity: string
  license?: unknown
}

// Bun's hoisted linker can invert the nested and top-level versions in
// bun.lock. Resolve each edge from its actual issuer, including packages
// that do not export package.json. Never search past a conflicting version.
function installedLicenses(root: string, lock: BunLock, edges: Map<string, string[]>) {
  root = resolve(root)
  const locations = new Map<string, string>()
  const licenses = new Map<string, unknown>()
  for (const key of edges.keys()) {
    const workspace = lock.packages[key][0].split('@workspace:')[1]
    if (workspace) locations.set(join(root, workspace), key)
  }
  for (const [issuer, key] of locations) {
    for (const dep of edges.get(key)!) {
      const [id] = lock.packages[dep]
      if (id.includes('@workspace:')) continue
      const alias = packageParts(dep).at(-1)!
      for (let dir = issuer; ; dir = dirname(dir)) {
        const path = join(dir, 'node_modules', alias)
        if (existsSync(join(path, 'package.json'))) {
          const installed = readManifest(path)
          if (installed.name + '@' + installed.version !== id)
            throw Error(
              'Installed identity disagrees with bun.lock: ' + key + ' -> ' + dep
            )
          if (licenses.has(dep) && licenses.get(dep) !== installed.license)
            throw Error('Conflicting installed licences: ' + id)
          licenses.set(dep, installed.license)
          locations.set(path, dep)
          break
        }
        if (dir === root || dir === dirname(dir)) break
      }
    }
  }
  return licenses
}

export function productionSbom(
  root: string,
  lock: BunLock,
  artifacts: Map<string, Artifact>,
  roots = [...artifacts.keys()]
) {
  if (!artifacts.size) throw Error('Empty public package inventory')
  const platformFile = join(root, 'repo/ci/gates/platform-licenses.json')
  const platform: Record<string, PlatformLicense> = existsSync(platformFile)
    ? JSON.parse(readFileSync(platformFile, 'utf8'))
    : {}
  const violations: Violation[] = []
  const components = new Map<
    string,
    {
      type: 'library'
      'bom-ref': string
      name: string
      group?: string
      version: string
      properties: { name: string; value: string }[]
      hashes: NonNullable<ReturnType<typeof digest>>[]
      licenses?: (
        | { license: { name: string } | { id: string } }
        | { expression: string }
      )[]
    }
  >()
  const dependencies = new Map<string, Set<string>>()
  const keyToRef = new Map<string, string>()
  const edges = graph(lock, roots)
  // Keep all resolved peers in CycloneDX and check their identities and
  // digests. Only non-peer paths assign licence responsibility to a root.
  const owned = graph(lock, roots, undefined, { includePeers: false })
  const runtime = runtimePaths(
    roots.filter((name) => packageClass(name) === 'runtime'),
    owned
  )
  const tooling = runtimePaths(
    roots.filter((name) => packageClass(name) === 'tooling'),
    owned
  )
  const installed = installedLicenses(root, lock, edges)
  for (const key of edges.keys()) {
    const [id, url, , sri] = lock.packages[key]
    const split = id.lastIndexOf('@')
    const sourceName = id.slice(0, split)
    const artifact = artifacts.get(sourceName)
    const workspace = id.includes('@workspace:')
    const name = workspace
      ? (lock.workspaces[id.split('@workspace:')[1]!]?.name ?? sourceName)
      : sourceName
    const version = workspace ? artifact?.version : id.slice(split + 1)
    if (!version) throw Error('Missing packed component: ' + name)
    const ref = 'pkg:npm/' + name.replace('@', '%40') + '@' + version
    keyToRef.set(key, ref)
    const hash = digest(workspace ? artifact?.integrity : sri)
    let license: unknown
    if (workspace) license = artifact?.license
    else {
      if (installed.has(key)) license = installed.get(key)
      else if (platform[id]?.integrity === sri) license = platform[id].license
      else
        throw Error(
          'Missing installed manifest or integrity-bound platform license metadata: ' + id
        )
    }
    const label = name + '@' + version
    if (!workspace && license == null) license = verifiedMit(label, sri)
    if (!hash)
      violations.push({ path: 'bun.lock', rule: 'component-digest', snippet: label })
    const path = runtime.get(key) ?? tooling.get(key)
    const scope = runtime.has(key) ? 'runtime' : tooling.has(key) ? 'tooling' : 'consumer'
    const archive = name.split('/').at(-1) + '-' + version + '.tgz'
    const unmodified =
      !workspace &&
      hash &&
      !lock.patchedDependencies?.[id] &&
      (url === '' || url === 'https://registry.npmjs.org/' + name + '/-/' + archive)
    const selected =
      productionLicense(name, license) ||
      (scope === 'tooling' && unmodified ? toolingLicense(name, license) : undefined)
    const accepted = selected || (workspace && license === 'UNLICENSED')
    const description = label + ' ' + (license ?? '(missing license)')
    if (path && !accepted)
      violations.push({
        path: 'bun.lock',
        rule: 'component-license',
        snippet: description,
      })
    if (path && (!accepted || (scope === 'runtime' && toolingOnly(name)))) {
      violations.push({
        path: 'bun.lock',
        rule: 'published-' + scope + '-license',
        snippet: path + ' (' + description + ')',
      })
    }
    // One npm identity can occur at multiple lock paths. A peer-only
    // occurrence must never hide a runtime or build dependency.
    const prior = components.get(ref)?.properties[0].value
    if (prior === 'runtime' || (prior && scope === 'consumer')) continue
    const [group, leaf] = name.includes('/') ? name.split('/') : [undefined, name]
    components.set(ref, {
      type: 'library',
      'bom-ref': ref,
      properties: [{ name: 'thestralui:license-scope', value: scope }],
      group,
      name: leaf,
      version,
      hashes: hash ? [hash] : [],
      licenses: selected
        ? [
            selected.includes(' AND ')
              ? { expression: selected }
              : { license: { id: selected } },
          ]
        : typeof license === 'string'
          ? [{ license: { name: license } }]
          : undefined,
    })
  }
  for (const [key, children] of edges) {
    const ref = keyToRef.get(key)!
    const dest = dependencies.get(ref) ?? new Set<string>()
    for (const child of children) dest.add(keyToRef.get(child)!)
    dependencies.set(ref, dest)
  }
  return {
    bom: {
      bomFormat: 'CycloneDX',
      specVersion: '1.6',
      version: 1,
      components: [...components.values()].sort((a, b) =>
        a['bom-ref'].localeCompare(b['bom-ref'])
      ),
      dependencies: [...dependencies.keys()]
        .sort()
        .map((ref) => ({ ref, dependsOn: [...dependencies.get(ref)!].sort() })),
    },
    violations,
  }
}
