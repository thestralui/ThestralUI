import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  DEPENDENCY_FIELDS,
  RUNTIME_DEPENDENCY_FIELDS,
  type PackageManifest,
} from '../../release/v3-release-dry-run-lib'

export interface Fields extends PackageManifest {
  optionalPeers?: string[]
  peerDependenciesMeta?: Record<string, { optional?: boolean }>
}

type RegistryEntry = [string, string, Fields, string]
type WorkspaceEntry = [string]
export interface BunLock {
  lockfileVersion: number
  configVersion: number
  workspaces: Record<string, Fields>
  patchedDependencies?: Record<string, string>
  packages: Record<string, RegistryEntry | WorkspaceEntry>
  overrides?: Record<string, string | Record<string, string>>
}

export const readLock = (root: string): BunLock =>
  Bun.JSONC.parse(readFileSync(join(root, 'bun.lock'), 'utf8')) as BunLock
export const readManifest = (root: string): Fields =>
  JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
export const sha512 = (bytes: Buffer) =>
  'sha512-' + createHash('sha512').update(bytes).digest('base64')
export function digest(integrity: string | undefined) {
  const match = /^(sha256|sha512)-([A-Za-z0-9+/]+={0,2})$/.exec(integrity ?? '')
  if (!match) return
  const bytes = Buffer.from(match[2], 'base64')
  if (
    bytes.length !== (match[1] === 'sha512' ? 64 : 32) ||
    bytes.toString('base64') !== match[2]
  )
    return
  return {
    alg: match[1] === 'sha512' ? 'SHA-512' : 'SHA-256',
    content: bytes.toString('hex'),
  }
}

export const packageParts = (key: string) => key.match(/(?:@[^/]+\/)?[^/]+/g) ?? []

export function resolveKey(lock: BunLock, issuer: string, dep: string) {
  const parts = packageParts(issuer)
  for (;;) {
    const key = [...parts, dep].join('/')
    if (Object.hasOwn(lock.packages, key)) return key
    if (!parts.length) return
    parts.pop()
  }
}

export function graph(
  lock: BunLock,
  roots: string[],
  extraRoot?: Fields,
  { includePeers = true } = {}
) {
  const edges = new Map<string, string[]>()
  function children(issuer: string, manifest: Fields, dev = false) {
    const found = new Set<string>()
    for (const field of dev ? DEPENDENCY_FIELDS : RUNTIME_DEPENDENCY_FIELDS) {
      if (!includePeers && field === 'peerDependencies') continue
      for (const dep of Object.keys(manifest[field] ?? {})) {
        const key = resolveKey(lock, issuer, dep)
        if (key) found.add(key)
        else if (
          field !== 'peerDependencies' ||
          !(
            manifest.optionalPeers?.includes(dep) ||
            manifest.peerDependenciesMeta?.[dep]?.optional
          )
        ) {
          throw Error(`Missing locked ${field}.${dep} of ${issuer || 'consumer'}`)
        }
      }
    }
    return [...found].sort()
  }
  const pending = [...roots, ...(extraRoot ? children('', extraRoot, true) : [])]
  while (pending.length) {
    const key = pending.pop()!
    if (edges.has(key)) continue
    const entry = lock.packages[key]
    if (!entry) throw Error('Missing lock entry for ' + key)
    const manifest = entry[2] ?? lock.workspaces[entry[0].split('@workspace:')[1]]
    if (!manifest) throw Error('Missing locked manifest for ' + key)
    const deps = children(key, manifest)
    edges.set(key, deps)
    pending.push(...deps)
  }
  return edges
}
