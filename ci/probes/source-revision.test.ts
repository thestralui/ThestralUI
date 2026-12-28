import { expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sourceRevision } from '../../repo/release/lib/source-revision.mjs'

test('source exports with different bytes get distinct receipts and restoring bytes restores the receipt', async () => {
  const root = await mkdtemp(join(tmpdir(), 'thestralui-revision-'))
  try {
    const file = join(root, 'example.ts')
    await writeFile(file, 'one')
    const before = sourceRevision(root)
    expect(before.tree).toMatch(/^export-sha256:[a-f\d]{64}$/)
    await writeFile(file, 'two')
    expect(sourceRevision(root).tree).not.toBe(before.tree)
    await writeFile(file, 'one')
    expect(sourceRevision(root)).toEqual(before)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
