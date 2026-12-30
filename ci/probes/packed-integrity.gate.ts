import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import {
  discoverPublicWorkspacePackages,
  tarMemberError,
} from '../../repo/release/v3-release-dry-run-lib'
import type { Violation } from '../../repo/ci/lib/exceptions'
import { inspectSecrets } from './integrity'
import type { Gate } from './run'
import { packWorkspace } from '../../repo/release/lib/workspace-archive'
import {
  cachedArchivePaths,
  preparedArchives,
  tarInventory,
} from '../../repo/ci/lib/security-supply-chain-archives'

const absolutePath = /^(?:\/|\\|[a-z]:[\\/]|file:)/i
function sourceMapFindings(path: string, text: string): Violation[] {
  const findings: Violation[] = []
  function inspect(value: unknown) {
    if (!value || typeof value !== 'object') throw Error('Expected a source map object')
    const map = value as {
      sources?: unknown
      file?: unknown
      sourceRoot?: unknown
      sections?: unknown
    }
    const names = [map.file, map.sourceRoot]
    if (Array.isArray(map.sources)) names.push(...map.sources)
    if (Array.isArray(map.sections)) {
      for (const section of map.sections) {
        if (section.map) inspect(section.map)
        if (section.url) names.push(section.url)
      }
    }
    for (const name of names) {
      if (typeof name === 'string' && absolutePath.test(name)) {
        findings.push({
          path,
          rule: 'absolute-source-map',
          snippet: name,
          message: 'Source map contains an absolute filesystem path',
        })
      }
    }
  }
  try {
    if (path.endsWith('.map')) inspect(JSON.parse(text))
    else if (/\.(?:[cm]?js|jsx|css)$/.test(path)) {
      for (const match of text.matchAll(/[#@]\s*sourceMappingURL\s*=\s*([^\s*]+)/g)) {
        const url = match[1]!
        if (absolutePath.test(url))
          findings.push({
            path,
            rule: 'absolute-source-map',
            snippet: url,
            message: 'Absolute source map URL',
          })
        if (!url.startsWith('data:')) continue
        const comma = url.indexOf(',')
        if (comma < 0) throw Error('Malformed inline source map URL')
        const payload = url.slice(comma + 1)
        const json = /;base64$/i.test(url.slice(0, comma))
          ? Buffer.from(payload, 'base64').toString()
          : decodeURIComponent(payload)
        inspect(JSON.parse(json))
      }
    }
  } catch {
    findings.push({ path, rule: 'invalid-source-map', snippet: 'malformed map' })
  }
  return findings
}

// Inspect the archive as data. Compare the raw tar inventory with Bun's regular
// files so normalization, duplicate members, or links cannot hide the payload.
export async function inspectPackedArchive(
  archive: string,
  packagePath: string,
  inventory?: string[]
) {
  const list = inventory ?? tarInventory(archive)
  const bytes = await Bun.file(archive).arrayBuffer()
  const files = await new Bun.Archive(bytes).files()
  let releases: Record<string, { version: string }> | undefined
  if (
    packagePath ===
    'devtools/cli/tests/package-migration/release/release-declarations.tar.gz'
  ) {
    const lock = await Bun.file(join(dirname(archive), 'releases.json')).json()
    if (Bun.CryptoHasher.hash('sha256', bytes, 'hex') !== lock.declarationsSha256)
      throw Error('Release declaration archive digest mismatch')
    releases = lock.packages
    if (!releases || !Object.keys(releases).length) throw Error('Empty release inventory')
    for (const [name, pin] of Object.entries(releases)) {
      const manifest = await files.get(`node_modules/${name}/package.json`)?.json()
      if (manifest?.name !== name || manifest?.version !== pin.version)
        throw Error('Release pin mismatch for ' + name)
    }
  } else if (!files.has('package/package.json')) {
    throw Error(`${packagePath}: missing packed manifest`)
  }
  const seen = new Set<string>()
  const violations: Violation[] = []
  for (const name of list) {
    let member = name
    let prefix = packagePath
    if (releases) {
      const match = /^node_modules\/(@[^/]+\/[^/]+|[^/]+)\/(.+)$/.exec(name)
      if (!match || !Object.hasOwn(releases, match[1]))
        throw Error('Unpinned release member: ' + name)
      member = 'package/' + match[2]
      prefix = join(packagePath, 'node_modules', match[1])
    }
    const problem = tarMemberError(member)
    if (problem) {
      violations.push({
        path: packagePath + '/package.json',
        rule: 'archive-member',
        snippet: name,
        message: problem,
      })
    }
    if (seen.has(name)) throw Error(`${packagePath}: duplicate archive member ${name}`)
    seen.add(name)
    if (name.endsWith('/')) continue
    const file = files.get(name)
    if (!file)
      throw Error(`${packagePath}: non-regular or mismatched archive member ${name}`)
    if (!member.startsWith('package/') || /(?:^|\/)\.{1,2}(?:\/|$)|\\|\/\//.test(member))
      continue
    const path = join(prefix, member.slice('package/'.length))
    const bytes = Buffer.from(await file.arrayBuffer())
    violations.push(...inspectSecrets(path, bytes.toString('latin1')))
    if (/\.(?:map|[cm]?js|jsx|css)$/.test(path))
      violations.push(...sourceMapFindings(path, bytes.toString('utf8')))
  }
  for (const name of files.keys()) {
    if (!seen.has(name))
      throw Error(`${packagePath}: archive reader disagrees on ${name}`)
  }
  return violations
}

export default {
  name: 'packed-integrity',
  description:
    'Pack public workspaces and scan archive member paths, bytes, and source maps.',
  async run(root = process.cwd()) {
    const packages = await discoverPublicWorkspacePackages(root)
    if (!packages.length) throw Error('No public packages discovered')
    const cached = cachedArchivePaths(root)
    const prepared = preparedArchives(root, packages)
    const temporary = await mkdtemp(join(tmpdir(), 'thestralui-packed-integrity-'))
    const target = join(temporary, 'package.tgz')
    const violations: Violation[] = []
    try {
      for (const pkg of packages) {
        const item = prepared?.packages.get(pkg.relativeDir)
        if (!item) packWorkspace(pkg.dir, target)
        violations.push(
          ...(await inspectPackedArchive(
            item?.archive ?? target,
            pkg.relativeDir,
            item?.inventory
          ))
        )
      }
      for (const tarball of cached)
        violations.push(
          ...(await inspectPackedArchive(
            join(root, tarball),
            tarball,
            prepared?.cached.get(tarball)?.inventory
          ))
        )
    } finally {
      await rm(temporary, { recursive: true, force: true })
    }
    return {
      violations,
      notes: [
        `Scanned ${packages.length} public packages and ${cached.length} cached archives`,
      ],
    }
  },
} satisfies Gate
