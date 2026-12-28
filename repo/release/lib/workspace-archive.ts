import { RUNTIME_DEPENDENCY_FIELDS } from '../v3-release-dry-run-lib'
import type { Fields } from '../../ci/lib/production-dependencies'
import { execFileSync } from 'node:child_process'

export function packWorkspaceArgs(target: string) {
  return [
    'pm',
    'pack',
    '--ignore-scripts',
    '--gzip-level',
    '1',
    '--quiet',
    '--filename',
    target,
  ]
}

export function packWorkspace(dir: string, target: string) {
  execFileSync('bun', packWorkspaceArgs(target), {
    cwd: dir,
    stdio: ['ignore', 'ignore', 'pipe'],
  })
}

export function packedManifestArgs(archive: string) {
  return ['-xOzf', archive, 'package/package.json']
}

export function readPackedManifest(archive: string): Fields {
  return JSON.parse(
    execFileSync('tar', packedManifestArgs(archive), { encoding: 'utf8' })
  )
}

export function runtimeLockFields(pkg: Fields) {
  const meta: Fields = {}
  for (const field of RUNTIME_DEPENDENCY_FIELDS) if (pkg[field]) meta[field] = pkg[field]
  const optionalPeers = Object.keys(pkg.peerDependenciesMeta ?? {}).filter(
    (p) => pkg.peerDependenciesMeta?.[p]?.optional
  )
  if (optionalPeers.length) meta.optionalPeers = optionalPeers
  if (pkg.bin) meta.bin = pkg.bin
  return meta
}
