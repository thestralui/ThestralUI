import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { sourceFiles } from '../../../ci/probes/integrity'
import type { WorkspacePackage } from '../../release/v3-release-dry-run-lib'
import { sha512, type Fields } from './production-dependencies'
import { sourceRevision } from '../../release/lib/source-revision.mjs'
import {
  packedManifestArgs,
  packWorkspaceArgs,
  readPackedManifest,
} from '../../release/lib/workspace-archive'

export function cachedArchivePaths(root: string) {
  return sourceFiles(root).filter((path) => /\.(?:tgz|tar\.gz)$/i.test(path))
}

function tarInventoryArgs(archive: string) {
  return ['-tzf', archive]
}

function members(output: string) {
  return output.trimEnd().split('\n')
}

export function tarInventory(archive: string) {
  return members(
    execFileSync('tar', tarInventoryArgs(archive), {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    })
  )
}

type ArchiveRecord = { path: string; digest: string; inventory: string[] }

type Receipt = {
  source: ReturnType<typeof sourceRevision>
  packages: ArchiveRecord[]
  cached: ArchiveRecord[]
}

export async function verifiedManifest(
  archive: string,
  inventory?: string[]
): Promise<Fields> {
  if (!inventory) return readPackedManifest(archive)
  const path = 'package/package.json'
  assert.equal(
    inventory.filter((name) => name === path).length,
    1,
    'Expected a single packed manifest'
  )
  const files = await new Bun.Archive(await Bun.file(archive).arrayBuffer()).files()
  const manifest = files.get(path)
  assert(manifest, 'Missing packed manifest')
  return manifest.json()
}

function archiveTargets(root: string, packages: WorkspacePackage[], dir: string) {
  return [
    ...packages.map((pkg, i) => ({
      pkg,
      path: pkg.relativeDir,
      archive: join(dir, i + '.tgz'),
    })),
    ...cachedArchivePaths(root).map((path) => ({
      pkg: undefined,
      path,
      archive: join(root, path),
    })),
  ]
}

export function planArchives(root: string, packages: WorkspacePackage[], dir: string) {
  return {
    source: sourceRevision(root),
    manifest: ['tar', ...packedManifestArgs('-')],
    members: ['tar', ...tarInventoryArgs('-')],
    archives: archiveTargets(root, packages, dir).map(({ pkg, archive }) => ({
      archive,
      ...(pkg && { cwd: pkg.dir, pack: ['bun', ...packWorkspaceArgs(archive)] }),
    })),
  }
}

type Measurement = { digest: string; members: string; manifest?: string }

export function sealArchives(
  root: string,
  packages: WorkspacePackage[],
  dir: string,
  measurements: { source: Receipt['source']; archives: Record<string, Measurement> }
) {
  const source = sourceRevision(root)
  assert.deepEqual(measurements.source, source, 'Source changed during packing')
  const targets = archiveTargets(root, packages, dir)
  assert.deepEqual(
    Object.keys(measurements.archives).sort(),
    targets.map(({ archive }) => archive).sort(),
    'Archive measurement roster mismatch'
  )
  const receipt: Receipt = { source, packages: [], cached: [] }
  for (const { pkg, path, archive } of targets) {
    const measured = measurements.archives[archive]
    assert.deepEqual(
      Object.keys(measured).sort(),
      pkg ? ['digest', 'manifest', 'members'] : ['digest', 'members'],
      'Archive measurement fields mismatch: ' + path
    )
    const digest = sha512(readFileSync(archive))
    assert.equal(digest, measured.digest, 'Archive changed after measurement: ' + path)
    const record = { path, digest, inventory: members(measured.members) }
    if (pkg) {
      const manifest = JSON.parse(measured.manifest!)
      assert.equal(manifest.name, pkg.name)
      assert.equal(manifest.version, pkg.version)
      receipt.packages.push(record)
    } else {
      receipt.cached.push(record)
    }
  }
  const file = join(dir, 'receipt.json')
  const bytes = Buffer.from(JSON.stringify(receipt))
  writeFileSync(file, bytes)
  return {
    SECURITY_SUPPLY_CHAIN_ARCHIVE_RECEIPT: file,
    SECURITY_SUPPLY_CHAIN_ARCHIVE_DIGEST: sha512(bytes),
  }
}

export function preparedArchives(root: string, packages: WorkspacePackage[]) {
  const file = process.env.SECURITY_SUPPLY_CHAIN_ARCHIVE_RECEIPT
  const digest = process.env.SECURITY_SUPPLY_CHAIN_ARCHIVE_DIGEST
  if (!file && !digest) return
  assert(file && digest, 'Incomplete archive receipt')
  const bytes = readFileSync(file)
  assert.equal(sha512(bytes), digest, 'Archive receipt digest mismatch')
  const receipt: Receipt = JSON.parse(bytes.toString())
  assert.deepEqual(
    receipt.source,
    sourceRevision(root),
    'Archive receipt source mismatch'
  )
  assert.deepEqual(
    receipt.packages.map((row) => row.path),
    packages.map((pkg) => pkg.relativeDir)
  )
  assert.deepEqual(
    receipt.cached.map((row) => row.path),
    cachedArchivePaths(root)
  )
  const expectedFiles = ['receipt.json', ...packages.map((_, index) => index + '.tgz')]
  assert.deepEqual(
    readdirSync(dirname(file)).sort(),
    expectedFiles.sort(),
    'Archive directory contents mismatch'
  )
  const checked = <T extends ArchiveRecord>(row: T, archive: string) => {
    assert.equal(
      sha512(readFileSync(archive)),
      row.digest,
      'Archive digest mismatch: ' + row.path
    )
    return { ...row, archive }
  }
  return {
    packages: new Map(
      receipt.packages.map((row, i) => [
        row.path,
        checked(row, join(dirname(file), i + '.tgz')),
      ])
    ),
    cached: new Map(
      receipt.cached.map((row) => [row.path, checked(row, join(root, row.path))])
    ),
  }
}
