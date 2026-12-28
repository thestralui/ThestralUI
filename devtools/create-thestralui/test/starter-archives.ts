import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { sha512 } from '../../../../repo/ci/lib/production-dependencies'
import { sourceRevision } from '../../../../repo/release/lib/source-revision.mjs'
import { packWorkspace } from '../../../../repo/release/lib/workspace-archive'
import {
  discoverPublicWorkspacePackages,
  expandInternalPackageClosure,
} from '../../../../repo/release/v3-release-dry-run-lib'
import { root } from './starter-fixture'

export async function starterArchiveOverrides(
  directory: string,
  mode: 'pack' | 'verify'
) {
  const packages = expandInternalPackageClosure(
    await discoverPublicWorkspacePackages(root),
    ['thestralui', '@thestralui/config', '@thestralui/eslint-plugin']
  )
  const hashes: Record<string, string> = {}
  const overrides: Record<string, string> = {}
  const files = ['receipt.json']
  if (mode === 'pack') mkdirSync(directory, { recursive: true })
  for (const { name, dir } of packages) {
    const filename = name.replace('/', '-') + '.tgz'
    const archive = resolve(directory, filename)
    if (mode === 'pack') packWorkspace(dir, archive)
    hashes[name] = sha512(readFileSync(archive))
    overrides[name] = 'file:' + archive
    files.push(filename)
  }
  const receipt = { source: sourceRevision(root), packages: hashes }
  const receiptFile = join(directory, 'receipt.json')
  if (mode === 'pack') writeFileSync(receiptFile, JSON.stringify(receipt))
  else assert.deepEqual(JSON.parse(readFileSync(receiptFile, 'utf8')), receipt)
  assert.deepEqual(readdirSync(directory).sort(), files.sort())
  return overrides
}

if (import.meta.main) {
  const directory = process.argv[2]
  if (!directory) throw Error('Supply the starter archive directory')
  await starterArchiveOverrides(directory, 'pack')
}
