import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import {
  createTemporaryPackManifest,
  stableJson,
} from '../../../repo/release/v3-release-dry-run-lib'

interface Workspace {
  path: string
  manifest: { name: string; version: string; private?: boolean }
}

export function packNpmWorkspaces(
  snapshot: string,
  destination: string,
  workspaces: readonly Workspace[]
): Map<string, string> {
  const stage = mkdtempSync(join(tmpdir(), 'pkg-integrity-npm-stage-'))
  const versions = new Map(
    workspaces.map(({ manifest }) => [manifest.name, manifest.version])
  )
  const expected = new Map<string, { name: string; version: string }>()
  const directories: string[] = []
  const ignored = new Set(['.git', '.turbo', 'node_modules'])
  const out = resolve(destination)
  try {
    for (const { path, manifest } of workspaces) {
      if (manifest.private) continue
      const directory = dirname(path)
      const original = JSON.parse(readFileSync(join(snapshot, path), 'utf8'))
      const released = createTemporaryPackManifest(
        original,
        versions,
        snapshot,
        directory
      )
      const copy = join(stage, String(directories.length))
      cpSync(join(snapshot, directory), copy, {
        recursive: true,
        verbatimSymlinks: true,
        filter: (file) => !ignored.has(basename(file)),
      })
      writeFileSync(join(copy, 'package.json'), stableJson(released))
      assert(
        released.name && !expected.has(released.name),
        'Duplicate release archive ' + released.name
      )
      expected.set(released.name, manifest)
      directories.push(copy)
    }
    assert(directories.length, 'No public workspaces to pack with npm')
    mkdirSync(out, { recursive: true })
    const stdout = execFileSync(
      'npm',
      [
        '--cache',
        process.env.npm_config_cache ?? join(stage, 'npm-cache'),
        'pack',
        '--ignore-scripts',
        '--json',
        '--pack-destination',
        out,
        ...directories,
      ],
      { cwd: stage, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
    )
    const records: { name: string; version: string; filename: string }[] = Object.values(
      JSON.parse(stdout)
    )
    const packages = new Map<string, string>()
    const filenames = new Set<string>()
    for (const { name, version, filename } of records) {
      assert(
        expected.get(name)?.version === version,
        'Unexpected npm archive ' + name + '@' + version
      )
      assert(
        typeof filename === 'string' &&
          filename === basename(filename) &&
          filename.endsWith('.tgz'),
        'Invalid npm archive filename for ' + name
      )
      const workspace = expected.get(name)!.name
      assert(
        !packages.has(workspace) && !filenames.has(filename),
        'Duplicate npm archive ' + filename
      )
      const archive = join(out, filename)
      assert(existsSync(archive), 'Missing npm archive ' + archive)
      packages.set(workspace, archive)
      filenames.add(filename)
    }
    for (const { name } of expected.values())
      assert(packages.has(name), 'npm pack did not report ' + name)
    return packages
  } finally {
    rmSync(stage, { recursive: true, force: true })
  }
}
