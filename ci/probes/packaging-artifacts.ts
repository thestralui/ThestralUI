import { publishedPackageName } from '../../repo/release/release-npm-registry'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { discoverWorkspaces } from '../../repo/build/workspaces'
import type { Violation } from '../../repo/ci/lib/exceptions'
import { packNpmWorkspaces } from './pkg-integrity/npm-pack'

interface Artifact {
  name: string
  version: string
  filename: string
  sha256: string
  manifestPath: string
  workspaceName: string
}
interface Manifest {
  name: string
  version: string
  private?: boolean
  exports?: unknown
  main?: string
  module?: string
  types?: string
  'react-native'?: unknown
  bin?: unknown
}

function command(cwd: string, executable: string, args: string[]) {
  return execFileSync(executable, args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  }).trim()
}

function sha256(file: string) {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}

function workspaces(root: string) {
  return discoverWorkspaces(root).map(({ relativeDir, manifest }) => ({
    path: join(relativeDir, 'package.json'),
    manifest: manifest as Manifest,
  }))
}

function targets(value: unknown, key: string): Array<[string, string]> {
  if (typeof value === 'string') return [[key, value]]
  if (!value || typeof value !== 'object') return []
  return Object.entries(value).flatMap(([field, target]) =>
    targets(target, key + '.' + field)
  )
}

function wildcard(target: string) {
  const [prefix, ...parts] = target.split('*').map((part) => RegExp.escape(part))
  // Node substitutes the same subpath for every star in a target.
  return new RegExp('^' + prefix + '(.*)' + parts.join('\\1') + '$')
}

function wildcardViolations(exports: unknown, files: Set<string>, path: string) {
  const violations: Violation[] = []
  if (!exports || typeof exports !== 'object' || Array.isArray(exports)) return violations
  const entries = Object.entries(exports).sort(
    ([a], [b]) => b.indexOf('*') - a.indexOf('*') || b.length - a.length
  )
  const keys = new Set(entries.map(([key]) => key))
  const higherPriority: RegExp[] = []
  for (const [key, value] of entries) {
    if (!key.includes('*')) continue
    const patterns = targets(value, key).filter(([, target]) => target.includes('*'))
    const captures = new Set<string>()
    for (const [, target] of patterns) {
      const expression = wildcard(target.replace(/^\.\//, ''))
      for (const file of files) {
        const capture = expression.exec(file)?.[1]
        if (capture) captures.add(capture)
      }
    }
    for (const item of captures) {
      const subpath = key.replace('*', () => item)
      // Exact subpaths and more specific patterns (including null exclusions) win.
      if (keys.has(subpath) || higherPriority.some((pattern) => pattern.test(subpath)))
        continue
      for (const [condition, target] of patterns) {
        const file = target.replaceAll('*', () => item).replace(/^\.\//, '')
        if (!files.has(file))
          violations.push({
            path,
            rule: 'packed-target',
            snippet: condition + ' (' + subpath + ') -> ' + file,
          })
      }
    }
    higherPriority.push(wildcard(key))
  }
  return violations
}

async function directoryEntry(
  field: string,
  file: string,
  files: Set<string>,
  archive: Map<string, File>
) {
  const indexes =
    field === 'types'
      ? ['index.d.ts', 'index.ts', 'index.tsx']
      : ['index.js', 'index.mjs', 'index.cjs', 'index.json', 'index.node']
  const nested = archive.get('package/' + file + '/package.json')
  if (nested) {
    const manifest = await nested.json()
    const entry = manifest[field] ?? manifest.main
    if (typeof entry === 'string') {
      const target = join(file, entry)
      if (
        files.has(target) ||
        (field !== 'types' &&
          ['.js', '.json', '.node'].some((ext) => files.has(target + ext)))
      )
        return true
      if (indexes.some((index) => files.has(join(target, index)))) return true
    }
  }
  return indexes.some((index) => files.has(join(file, index)))
}

async function checkTargets(
  manifest: Manifest,
  source: Manifest,
  archive: Map<string, File>,
  path: string
) {
  const files = new Set([...archive.keys()].map((file) => file.replace(/^package\//, '')))
  const violations = wildcardViolations(manifest.exports, files, path)
  const fields = ['exports', 'main', 'module', 'types', 'react-native', 'bin'] as const
  let entries = 0
  for (const field of fields) {
    // A packer can normalize bin metadata, including dropping missing executables.
    const declared = new Map([
      ...targets(source[field], field),
      ...targets(manifest[field], field),
    ])
    for (const [key, target] of declared) {
      const file = target.replace(/^\.\//, '')
      if (field !== 'exports' || file !== 'package.json') entries++
      const expression = file.includes('*') ? wildcard(file) : undefined
      const exists = expression
        ? [...files].some((entry) => expression.test(entry))
        : files.has(file)
      if (exists) continue
      if (
        (field === 'main' || field === 'module' || field === 'types') &&
        (await directoryEntry(field, file, files, archive))
      )
        continue
      violations.push({ path, rule: 'packed-target', snippet: key + ' -> ' + target })
    }
  }
  if (!entries) violations.push({ path, rule: 'packed-entry', snippet: manifest.name })
  return violations
}

export async function packSnapshot(root: string, destination: string) {
  mkdirSync(destination, { recursive: true })
  const artifacts: Artifact[] = []
  const violations: Violation[] = []
  const packages = workspaces(root)
  const tarballs = packNpmWorkspaces(root, destination, packages)
  for (const { path, manifest } of packages) {
    if (manifest.private) continue
    const tarball = tarballs.get(manifest.name)
    if (!tarball) throw Error('Missing packed archive for ' + manifest.name)
    const filename = basename(tarball)
    const bytes = readFileSync(tarball)
    const entries = await new Bun.Archive(bytes).files()
    const packedFile = entries.get('package/package.json')
    if (!packedFile) throw Error(path + ': archive has no package.json')
    const packed = (await packedFile.json()) as Manifest
    if (
      packed.name !== publishedPackageName(manifest.name) ||
      packed.version !== manifest.version
    )
      throw Error(path + ': packed name or version differs from source')
    violations.push(...(await checkTargets(packed, manifest, entries, path)))
    artifacts.push({
      name: packed.name,
      workspaceName: manifest.name,
      version: packed.version,
      filename,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      manifestPath: path,
    })
  }
  if (!artifacts.length) throw Error('No public workspace packages to check')
  return { artifacts, violations }
}

function copyBuildInputs(root: string, snapshot: string) {
  const paths = workspaces(root)
  const excluded = new Set([
    '.git',
    '.turbo',
    '.DS_Store',
    '.thestralui',
    '.thestralui-build-lock',
    'dist',
    'node_modules',
    'test-results',
  ])
  for (const file of [
    'package.json',
    'bun.lock',
    'bunfig.toml',
    'tsconfig.json',
    'repo/patches',
    'repo/build/starter-map.ts',
    'repo/build/workspaces.ts',
  ]) {
    if (existsSync(join(root, file)))
      cpSync(join(root, file), join(snapshot, file), { recursive: true })
  }
  // The scaffolder embeds the layout of the independently installed starter too.
  const starters = 'apps/starters'
  const starterRoot = join(root, starters)
  if (existsSync(starterRoot)) {
    for (const { root: app, relativeDir } of discoverWorkspaces(starterRoot, {
      includeStandalone: true,
    })) {
      const output = join(snapshot, starters, relativeDir)
      mkdirSync(output, { recursive: true })
      cpSync(join(app, 'package.json'), join(output, 'package.json'))
    }
  }
  for (const { path, manifest } of paths) {
    const input = manifest.private ? path : dirname(path)
    const output = join(snapshot, input)
    mkdirSync(dirname(output), { recursive: true })
    cpSync(join(root, input), output, {
      recursive: true,
      verbatimSymlinks: true,
      filter: (file) =>
        !excluded.has(basename(file)) &&
        !file.endsWith('.tsbuildinfo') &&
        !file.endsWith('.d.ts.map'),
    })
  }
  return paths
    .filter(({ manifest }) => !manifest.private)
    .map(({ manifest }) => manifest.name)
}

function sourceDigest(root: string) {
  const hash = createHash('sha256')
  function visit(dir: string) {
    const entries = readdirSync(join(root, dir), { withFileTypes: true })
    for (const entry of entries.sort((a, b) =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0
    )) {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) visit(path)
      else {
        const file = join(root, path)
        hash.update(
          JSON.stringify([
            path,
            entry.isSymbolicLink() ? 'symlink' : 'file',
            lstatSync(file).mode & 0o111,
            entry.isSymbolicLink() ? readlinkSync(file) : sha256(file),
          ])
        )
      }
    }
  }
  visit('')
  return hash.digest('hex')
}

function installBuildDependencies(snapshot: string) {
  command(snapshot, 'bun', ['install', '--frozen-lockfile', '--ignore-scripts'])
}

export async function buildArtifacts(
  root: string,
  destination: string,
  prepareDependencies = installBuildDependencies
) {
  const temporary = mkdtempSync(join(tmpdir(), 'thestralui-clean-pack-'))
  try {
    const source = join(temporary, 'source')
    const names = copyBuildInputs(root, source)
    async function build(label: string, archives: string) {
      const snapshot = join(temporary, label)
      cpSync(source, snapshot, { recursive: true, verbatimSymlinks: true })
      prepareDependencies(snapshot)
      command(snapshot, 'node', [
        'devtools/package-build/thestralui-build-workspace.js',
        ...names.flatMap((name) => ['--filter', name]),
      ])
      const packed = await packSnapshot(snapshot, archives)
      rmSync(snapshot, { recursive: true, force: true })
      return packed
    }
    const first = await build('first', destination)
    const second = await build('second', join(temporary, 'comparison'))
    const violations = first.violations
    const compared = new Map(second.artifacts.map((entry) => [entry.name, entry]))
    if (compared.size !== first.artifacts.length)
      throw Error('Independent builds packed different workspace sets')
    for (const candidate of first.artifacts) {
      const other = compared.get(candidate.name)
      if (
        !other ||
        candidate.version !== other.version ||
        candidate.sha256 !== other.sha256
      ) {
        violations.push({
          path: candidate.manifestPath,
          rule: 'reproducible-pack',
          snippet: candidate.name + '@' + candidate.version,
          message:
            'Independent builds produced different archives: ' +
            candidate.sha256 +
            ' vs ' +
            other?.sha256,
        })
      }
    }

    const provenance = existsSync(join(root, '.git'))
      ? {
          revision: command(root, 'git', ['log', '-1', '--format=%H']),
          tree: command(root, 'git', ['log', '-1', '--format=%T']),
          workingTreeDirty: Boolean(
            command(root, 'git', ['--no-optional-locks', 'status', '--porcelain'])
          ),
        }
      : { revision: null, tree: null }
    writeFileSync(
      join(destination, 'provenance.json'),
      JSON.stringify(
        {
          ...provenance,
          sourceSha256: sourceDigest(source),
          lockSha256: sha256(join(source, 'bun.lock')),
          node: command(root, 'node', ['--version']),
          npm: command(root, 'npm', ['--version']),
          bun: command(root, 'bun', ['--version']),
          packages: first.artifacts,
        },
        null,
        2
      ) + '\n'
    )
    return {
      violations,
      tarballs: new Map(
        first.artifacts.map((entry) => [
          entry.workspaceName,
          join(destination, entry.filename),
        ])
      ),
      notes: [
        `Compared ${first.artifacts.length} public tarballs from independent clean builds.`,
      ],
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true })
  }
}
