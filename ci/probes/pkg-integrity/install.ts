import { publishedPackageName } from '../../../repo/release/release-npm-registry'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import type { Violation } from '../../../repo/ci/lib/exceptions'
import {
  toolingOnly,
  fixtureTooling,
  productionLicense,
  runtimePaths,
  verifiedMit,
} from '../../../repo/ci/lib/licences'
import {
  assertInstalledPackagesAreIsolated,
  installedPackageRealPaths,
  isThestralUIPackage,
  readJson,
  RUNTIME_DEPENDENCY_FIELDS,
  stableJson,
  type PackageManifest,
} from '../../../repo/release/v3-release-dry-run-lib'

interface Archive extends PackageManifest {
  name: string
  version: string
  resolved: string
  integrity: string
}
interface Lock {
  lockfileVersion: number
  packages: Record<
    string,
    PackageManifest & { resolved?: string; integrity?: string; link?: boolean }
  >
}

function checkResolutions(lock: Lock, selected: Map<string, Archive>, react: string) {
  for (const [path, record] of Object.entries(lock.packages)) {
    if (!path) continue
    const name = path.split('node_modules/').at(-1)!
    if (name === 'react' || record.name === 'react') {
      assert.equal(record.version, react, `Unexpected React at ${path}`)
    }
    if (
      !selected.has(name) &&
      !isThestralUIPackage(name) &&
      !isThestralUIPackage(record.name ?? '')
    )
      continue
    const candidate = selected.get(name)
    assert(
      candidate &&
        !record.link &&
        record.resolved === candidate.resolved &&
        record.integrity === candidate.integrity &&
        record.version === candidate.version,
      `${path} must resolve to its exact candidate archive`
    )
  }
  for (const name of selected.keys())
    assert(lock.packages['node_modules/' + name], `Missing installed archive ${name}`)
}

interface Component {
  'bom-ref'?: string
  externalReferences?: { type: string; url: string }[]
  name: string
  group?: string
  version: string
  hashes?: { alg: string; content: string }[]
  licenses?: { expression?: string; license?: { id?: string; name?: string } }[]
}

const componentName = (component: Component) =>
  [component.group, component.name].filter(Boolean).join('/')

export function auditComponents(
  components: Component[],
  id: string,
  dependencies?: { ref: string; dependsOn: string[] }[]
): Violation[] {
  assert(components?.length, `${id} has an empty SBOM`)
  const violations: Violation[] = []
  // A dependency shared with the host fixture is still a runtime dependency
  // if any packed candidate can reach it. Missing graph data fails closed.
  const runtime =
    dependencies &&
    runtimePaths(
      components
        .filter((c) => isThestralUIPackage(componentName(c)))
        .map((c) => c['bom-ref']!),
      new Map(dependencies.map((d) => [d.ref, d.dependsOn]))
    )
  for (const component of components) {
    const name = componentName(component)
    assert(component.name && component.version, `${id} SBOM is missing package identity`)
    const snippet = name + '@' + component.version
    const fixture = id.startsWith('native-') ? 'native' : 'web'
    const path = `tests/consumers/${fixture}/locks/${id}.json`
    if (
      !component.hashes?.some(
        (h) =>
          (h.alg === 'SHA-512' && /^[0-9a-f]{128}$/i.test(h.content)) ||
          (h.alg === 'SHA-256' && /^[0-9a-f]{64}$/i.test(h.content))
      )
    )
      violations.push({ path, rule: 'consumer-sbom-digest', snippet })
    const ids = component.licenses?.map(
      (l) => l.license?.id ?? l.license?.name ?? l.expression
    )
    const hash = component.hashes?.find((h) => h.alg === 'SHA-512')
    const integrity =
      hash && 'sha512-' + Buffer.from(hash.content, 'hex').toString('base64')
    const distribution = component.externalReferences?.find(
      (r) => r.type === 'distribution'
    )?.url
    const ref = component['bom-ref']
    // npm omits UNLICENSED. The production gate checks the packed first-party manifest.
    const licensed = ids?.length
      ? ids.every(
          (license) =>
            productionLicense(name, license) ||
            (license &&
              ref &&
              runtime &&
              !runtime.has(ref) &&
              fixtureTooling(id, name, component.version, license, distribution))
        )
      : isThestralUIPackage(name) || verifiedMit(snippet, integrity)
    if (!licensed || (ref && runtime?.has(ref) && toolingOnly(name))) {
      violations.push({
        path,
        rule: 'consumer-license',
        snippet: `${snippet} ${ids?.join(', ') || '(undeclared)'}`,
      })
    }
  }
  return violations
}

export async function installConsumer(
  root: string,
  cwd: string,
  id: string,
  requested: readonly string[],
  tarballs: ReadonlyMap<string, string>
) {
  const manifestFile = join(cwd, 'package.json')
  const lockFile = join(cwd, 'package-lock.json')
  const manifest = await readJson<PackageManifest>(manifestFile)
  const lock = await readJson<Lock>(lockFile)
  assert.equal(lock.lockfileVersion, 3, `${id} requires an npm v3 lock`)
  assert.equal(lock.packages[''].name, manifest.name)
  for (const field of ['dependencies', 'devDependencies'] as const) {
    assert.deepEqual(
      lock.packages[''][field] ?? {},
      manifest[field] ?? {},
      `${id} has a stale ${field} lock`
    )
  }
  const react = manifest.dependencies?.react
  assert(react && /^\d+\.\d+\.\d+$/.test(react), `${id} must pin React`)
  const selected = new Map<string, Archive>()
  const queue = new Set(requested)
  for (const name of queue) {
    const file = tarballs.get(name)
    assert(file, `No candidate archive for ${name}`)
    const bytes = await readFile(file)
    const entries = await new Bun.Archive(bytes).files()
    const packageJson = entries.get('package/package.json')
    assert(packageJson, `Missing packed manifest for ${name}`)
    const candidate = (await packageJson.json()) as Archive
    assert.equal(candidate.name, publishedPackageName(name))
    assert(candidate.version, `Missing version for ${name}`)
    candidate.resolved = 'file:' + relative(cwd, file)
    candidate.integrity = 'sha512-' + createHash('sha512').update(bytes).digest('base64')
    for (const field of RUNTIME_DEPENDENCY_FIELDS) {
      for (const dep of Object.keys(candidate[field] ?? {})) {
        if (tarballs.has(dep) || isThestralUIPackage(dep)) queue.add(dep)
      }
    }
    selected.set(name, candidate)
    const key = 'node_modules/' + name
    assert(!lock.packages[key], `${id} external lock contains candidate ${name}`)
    manifest.dependencies![name] = candidate.resolved
    // npm ci compares the archive's dependency graph with the committed third-party lock.
    const entry: Lock['packages'][string] = {
      ...(candidate.name !== name && { name: candidate.name }),
      version: candidate.version,
      resolved: candidate.resolved,
      integrity: candidate.integrity,
    }
    for (const field of [
      ...RUNTIME_DEPENDENCY_FIELDS,
      'peerDependenciesMeta',
      'bin',
      'license',
      'engines',
    ] as const) {
      if (candidate[field] !== undefined)
        Object.assign(entry, { [field]: candidate[field] })
    }
    lock.packages[key] = entry
  }
  lock.packages[''].dependencies = manifest.dependencies
  checkResolutions(lock, selected, react)
  await writeFile(manifestFile, stableJson(manifest))
  await writeFile(lockFile, stableJson(lock))
  const cache = process.env.npm_config_cache ?? join(cwd, '..', 'npm-cache')
  execFileSync(
    'npm',
    ['--cache', cache, 'ci', '--no-audit', '--no-fund', '--prefer-offline'],
    {
      cwd,
      stdio: ['ignore', 'pipe', 'inherit'],
    }
  )
  // npm records the realized platform-specific tree separately from the input lock.
  checkResolutions(
    await readJson<Lock>(join(cwd, 'node_modules/.package-lock.json')),
    selected,
    react
  )
  const paths = await installedPackageRealPaths(cwd, [...selected.keys(), 'react'])
  assertInstalledPackagesAreIsolated(cwd, paths, root)
  assert.equal(
    (await readJson<PackageManifest>(join(paths.get('react')!, 'package.json'))).version,
    react
  )
  const bom = JSON.parse(
    execFileSync(
      'npm',
      [
        '--cache',
        cache,
        'sbom',
        '--package-lock-only',
        '--sbom-format=cyclonedx',
        '--omit=dev',
      ],
      {
        cwd,
        encoding: 'utf8',
        maxBuffer: 32 * 1024 * 1024,
      }
    )
  )
  return {
    count: selected.size,
    violations: auditComponents(bom.components, id, bom.dependencies),
  }
}
