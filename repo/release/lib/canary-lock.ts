import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { packWorkspace, runtimeLockFields } from './workspace-archive'
import {
  preparedArchives,
  verifiedManifest,
} from '../../ci/lib/security-supply-chain-archives'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import {
  createIsolatedCanaryManifest,
  DEPENDENCY_FIELDS,
  discoverPublicWorkspacePackages,
  expandInternalPackageClosure,
} from '../v3-release-dry-run-lib'
import {
  digest,
  graph,
  readManifest,
  sha512,
  type BunLock,
  type Fields,
} from '../../ci/lib/production-dependencies'

const canonicalCanary = 'tests/packed-consumers/v3-canary'

export async function reviewedCanary(root: string, lock: BunLock) {
  const dir = join(root, canonicalCanary)
  const committed = JSON.parse(
    readFileSync(join(root, 'repo/ci/gates/packed-canary.lock'), 'utf8')
  ) as {
    lockfileVersion: number
    workspaces: Record<string, Fields>
    overrides: Record<string, string>
    packages: Record<string, unknown[]>
  }
  if (committed.lockfileVersion !== 3) throw Error('Expected Bun v3 canary lock')
  const source = readManifest(dir)
  const workspaces = await discoverPublicWorkspacePackages(root)
  const selected = expandInternalPackageClosure(workspaces, [], source)
  const archives = selected.map(({ name, version }) => ({
    name,
    tarball:
      '../artifacts/' +
      name.replace(/^@/, '').replaceAll('/', '-') +
      '-' +
      version +
      '.tgz',
  }))
  const allNames = new Set(workspaces.map((pkg) => pkg.name))
  const manifest = createIsolatedCanaryManifest(source, archives, allNames)
  const expected: Fields = { name: manifest.name, version: manifest.version }
  for (const field of DEPENDENCY_FIELDS)
    if (manifest[field]) expected[field] = manifest[field]
  if (
    !isDeepStrictEqual(committed.workspaces, { '': expected }) ||
    !isDeepStrictEqual(committed.overrides, manifest.overrides)
  )
    throw Error('Packed canary manifest disagrees with reviewed lock')
  const selectedNames = new Set(selected.map((pkg) => pkg.name))
  const closure = graph(lock, [...selectedNames], source)
  if (
    !isDeepStrictEqual([...closure.keys()].sort(), Object.keys(committed.packages).sort())
  )
    throw Error('Update packed canary lock for changed dependency closure')
  for (const key of closure.keys()) {
    const entry = committed.packages[key]
    if (selectedNames.has(key)) {
      if (
        entry.length !== 3 ||
        entry[0] !== key + '@' + manifest.dependencies![key].slice(5) ||
        typeof entry[2] !== 'string' ||
        digest(entry[2])?.alg !== 'SHA-512'
      )
        throw Error('Packed canary requires an integrity-locked local archive: ' + key)
    } else if (!isDeepStrictEqual(entry, lock.packages[key]))
      throw Error('Update reviewed canary registry resolution: ' + key)
  }
  // The canonical consumer pins the bytes produced by Bun's packer. Release previews
  // can stage another version or use npm, so their actual archive bytes get checked separately.
  const temp = mkdtempSync(join(tmpdir(), 'thestralui-reviewed-archives-'))
  try {
    const prepared = preparedArchives(root, workspaces)
    const mismatched: string[] = []
    for (const pkg of selected) {
      const item = prepared?.packages.get(pkg.relativeDir)
      const archive = item?.archive ?? join(temp, 'package.tgz')
      if (!item) packWorkspace(pkg.dir, archive)
      const packed = sha512(readFileSync(archive))
      // Name every changed archive with its packed digest, so one run shows the whole review.
      if (packed !== committed.packages[pkg.name][2]) {
        mismatched.push(pkg.name + ' (packed ' + packed + ')')
        if (!item) rmSync(archive)
        continue
      }
      if (
        !isDeepStrictEqual(
          runtimeLockFields(await verifiedManifest(archive, item?.inventory)),
          committed.packages[pkg.name][1]
        )
      )
        throw Error('Reviewed archive dependency metadata mismatch: ' + pkg.name)
      if (!item) rmSync(archive)
    }
    if (mismatched.length)
      throw Error('Reviewed canary archive digest mismatch: ' + mismatched.join(', '))
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
  return { packages: committed.packages, count: closure.size }
}
