import { publishedPackageName } from '../release-npm-registry'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import {
  DEPENDENCY_FIELDS,
  isThestralUIPackage,
  type PackageManifest,
  type PackedArtifact,
} from '../v3-release-dry-run-lib'
import {
  digest,
  graph,
  packageParts,
  readLock,
  resolveKey,
  sha512,
  type Fields,
} from '../../ci/lib/production-dependencies'
import { productionSbom } from '../../ci/lib/production-sbom'
import { readPackedManifest, runtimeLockFields } from './workspace-archive'
import { reviewedCanary } from './canary-lock'
import { compare, loadBaseline } from '../../ci/lib/exceptions'

export async function prepareLockedCanary(
  root: string,
  dir: string,
  manifest: PackageManifest,
  artifacts: readonly Pick<PackedArtifact, 'name' | 'tarball' | 'sha256' | 'version'>[],
  useReviewedCanary = false
) {
  const lock = readLock(root)
  if (lock.lockfileVersion !== 3) throw Error('Expected committed Bun v3 workspace lock')
  const reviewedGuest = useReviewedCanary
    ? (await reviewedCanary(root, lock)).packages
    : undefined
  const packed = new Map(artifacts.map((a) => [a.name, a]))
  const packages: Record<string, unknown> = {}
  const inventory = new Map<
    string,
    { version: string; integrity: string; license?: unknown }
  >()
  const graphLock = { ...lock, workspaces: { ...lock.workspaces } }
  for (const [name, artifact] of packed) {
    const archive = readFileSync(artifact.tarball)
    if (createHash('sha256').update(archive).digest('hex') !== artifact.sha256)
      throw Error('Packed archive digest mismatch: ' + name)
    const pkg = readPackedManifest(artifact.tarball)
    if (pkg.name !== publishedPackageName(name) || pkg.version !== artifact.version)
      throw Error('Packed archive identity mismatch: ' + name)
    const ws = lock.packages[name]?.[0]?.split('@workspace:')[1]
    if (!ws || lock.workspaces[ws]?.name !== name)
      throw Error('Archive name is not a locked workspace: ' + name)
    graphLock.workspaces[ws] = pkg
    const archivePath = relative(dir, artifact.tarball)
    const spec = 'file:' + archivePath
    manifest.dependencies![name] = spec
    manifest.overrides![name] = spec
    const integrity = sha512(archive)
    packages[name] = [name + '@' + archivePath, runtimeLockFields(pkg), integrity]
    inventory.set(name, { version: artifact.version, integrity, license: pkg.license })
  }
  for (const key of graph(graphLock, [...packed.keys()], manifest).keys()) {
    const entry = lock.packages[key]
    const issuer = entry[2] ?? graphLock.workspaces[entry[0].split('@workspace:')[1]!]
    // Keep the reviewed root peers reachable when Bun hoists the isolated install.
    for (const peer of Object.keys(issuer.peerDependencies ?? {})) {
      const pinned = lock.packages[peer]
      if (pinned?.length !== 4 || resolveKey(lock, key, peer) !== peer) continue
      if (DEPENDENCY_FIELDS.some((field) => manifest[field]?.[peer])) continue
      const id = pinned[0]
      const split = id.lastIndexOf('@')
      manifest.devDependencies ??= {}
      manifest.devDependencies[peer] =
        id.slice(0, split) === peer ? id.slice(split + 1) : 'npm:' + id
    }
    if (Object.hasOwn(packages, key)) continue
    const alias = packageParts(key).at(-1)!
    const id = entry[0]
    const name = id.slice(0, id.lastIndexOf('@'))
    if (isThestralUIPackage(name) || isThestralUIPackage(alias) || entry.length !== 4)
      throw Error('Canary dependency must resolve to a staged archive: ' + key)
    if (
      !digest(entry[3]) ||
      (entry[1] && !entry[1].startsWith('https://registry.npmjs.org/'))
    )
      throw Error('Unverified registry resolution: ' + key)
    packages[key] = reviewedGuest?.[key] ?? entry
  }
  const locked: Fields = { name: manifest.name, version: manifest.version }
  for (const field of DEPENDENCY_FIELDS)
    if (manifest[field]) locked[field] = manifest[field]
  const isolated = {
    lockfileVersion: 3,
    configVersion: lock.configVersion,
    workspaces: { '': locked },
    overrides: manifest.overrides,
    packages,
  }
  writeFileSync(
    join(dir, '.npmrc'),
    'registry=https://registry.npmjs.org/\n@thestralui:registry=https://registry.invalid/\n'
  )
  writeFileSync(join(dir, 'bun.lock'), JSON.stringify(isolated, null, 2) + '\n')
  const { bom, violations } = productionSbom(root, graphLock, inventory)
  const reviewed = await loadBaseline('production-sbom', root)
  const issues = compare(violations, reviewed)
  if (issues.new.length || issues.expired.length)
    throw Error(
      'Release SBOM policy: ' + (issues.new[0]?.snippet ?? 'expired licence exception')
    )
  writeFileSync(join(dir, '..', 'release-sbom.json'), JSON.stringify(bom, null, 2) + '\n')
}
