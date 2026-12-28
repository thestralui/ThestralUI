import { expect, test } from 'bun:test'
import { mkdtemp, mkdir, copyFile, rm, writeFile } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { evidenceFindings } from './release-evidence.gate'
import { assertGateFails } from './self-test'

const path = '.github/PULL_REQUEST_TEMPLATE/release.md'
test('removing a physical device row invalidates the release template', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'thestralui-release-'))
  try {
    await mkdir(join(fixture, dirname(path)), { recursive: true })
    await copyFile(path, join(fixture, path))
    await assertGateFails(
      fixture,
      'release-evidence',
      async (root) => {
        const file = join(root, path)
        await writeFile(
          file,
          (await Bun.file(file).text()).replace(/^.*Physical iOS VoiceOver.*$/m, '')
        )
      },
      /Missing or malformed Physical iOS VoiceOver/
    )
  } finally {
    await rm(fixture, { recursive: true, force: true })
  }
})

test('stable evidence requires exact revision, checked rows, real dates and independent review', async () => {
  const revision = { commit: '1'.repeat(40), tree: '2'.repeat(40) }
  const body = (await Bun.file(path).text())
    .replace('<release PR head SHA>', revision.commit)
    .replace('<tested Git tree SHA>', revision.tree)
    .replaceAll('[ ]', '[x]')
    .replaceAll(/<device and OS>|<platform>/g, 'iPhone 16 / iOS 26')
    .replaceAll('<fixture>', 'Dialog focus')
    .replaceAll('<tester>', 'Alex')
    .replace('<reviewer>', 'Lee')
    .replaceAll('<YYYY-MM-DD>', '2025-01-03')
    .replaceAll(/<(evidence|comparison) URL>/g, 'https://example.org/run/42')
  expect(evidenceFindings(body, revision)).toEqual([])
  for (const invalid of [
    body.replace('[x]', '[ ]'),
    body.replace('Lee', 'Alex'),
    body.replace('2025-01-03', '2025-02-30'),
    body.replace(revision.tree, revision.commit),
  ]) {
    expect(evidenceFindings(invalid, revision).length).toBeGreaterThan(0)
  }
})
