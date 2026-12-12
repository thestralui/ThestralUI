import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Violation } from './exceptions'
import {
  digest,
  graph,
  packageParts,
  readManifest,
  type BunLock,
} from './production-dependencies'

const allowed = new Set([
  'MIT',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  '0BSD',
  // Owner record, 09:28: public-domain dedication, no obligations; react-native-svg data
  'CC0-1.0', // public-domain dedication for react-native-svg data files; more permissive than MIT
])
interface PlatformLicense {
  integrity: string
  license: string | null
}
interface Artifact {
  version: string
  integrity: string
  license?: unknown
}

export function productionSbom(
  root: string,
  lock: BunLock,
  artifacts: Map<string, Artifact>
) {
  if (!artifacts.size) throw Error('Empty public package inventory')
  const platformFile = join(root, 'gates/platform-licenses.json')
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
      hashes: NonNullable<ReturnType<typeof digest>>[]
      licenses?: { license: { name: string } | { id: string } }[]
    }
  >()
  const dependencies = new Map<string, Set<string>>()
  const keyToRef = new Map<string, string>()
  const edges = graph(lock, [...artifacts.keys()])
  for (const key of edges.keys()) {
    const [id, , , sri] = lock.packages[key]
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
    if (components.has(ref)) continue
    const hash = digest(workspace ? artifact?.integrity : sri)
    let license: unknown
    if (workspace) license = artifact?.license
    else {
      const parts = packageParts(key)
      const path = join(root, ...parts.map((part) => 'node_modules/' + part))
      if (existsSync(join(path, 'package.json'))) {
        const installed = readManifest(path)
        if (installed.name !== name || installed.version !== version)
          throw Error('Installed identity disagrees with bun.lock: ' + key)
        license = installed.license
      } else if (platform[id]?.integrity === sri) license = platform[id].license
      else
        throw Error(
          'Missing installed manifest or integrity-bound platform license metadata: ' + id
        )
    }
    const label = name + '@' + version
    if (!hash)
      violations.push({ path: 'bun.lock', rule: 'component-digest', snippet: label })
    // First-party packages are private and reserved by their owner; the list covers dependencies.
    if (
      typeof license !== 'string' ||
      !(allowed.has(license) || (workspace && license === 'UNLICENSED'))
    )
      violations.push({
        path: 'bun.lock',
        rule: 'component-license',
        snippet: label + ' ' + (license ?? '(missing license)'),
      })
    const [group, leaf] = name.includes('/') ? name.split('/') : [undefined, name]
    components.set(ref, {
      type: 'library',
      'bom-ref': ref,
      group,
      name: leaf,
      version,
      hashes: hash ? [hash] : [],
      licenses:
        typeof license === 'string'
          ? [{ license: allowed.has(license) ? { id: license } : { name: license } }]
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
