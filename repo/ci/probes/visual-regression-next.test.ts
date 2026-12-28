import { expect, test } from 'bun:test'
import { cp, readFile, symlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { stripVTControlCharacters } from 'node:util'
import { proveGateRejection, runFixtureGate, withGateFixture } from './self-test'

test('the Next gate rejects a broken field in the production document', async () => {
  const name = 'visual-regression-next'
  await withGateFixture('repo/ci/probes/fixtures/source', name, async (root) => {
    const fixture = 'repo/ci/probes/fixtures/next'
    await cp(fixture, join(root, fixture), { recursive: true })
    for (const entry of [
      'code/core',
      'code/ui',
      'code/compiler',
      'code/packages',
      'node_modules',
    ]) {
      await symlink(resolve(entry), join(root, entry))
    }
    const before = runFixtureGate(root, [name])
    expect(before.status, before.output).toBe(0)
    const editor = join(root, fixture, 'app/editor/Editor.jsx')
    const source = await readFile(editor, 'utf8')
    expect(source).toContain('placeholder="Working title"')
    await writeFile(
      editor,
      source.replace('placeholder="Working title"', 'placeholder="Missing title"')
    )
    const seeded = runFixtureGate(root, [name])
    proveGateRejection(
      name,
      before,
      { ...seeded, output: stripVTControlCharacters(seeded.output) },
      /Received:.*Missing title/
    )
  })
}, 300_000)
