import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { proveGateRejection, runFixtureGate } from './self-test'

test('removing Linux or restricting hydration to v3 fails the CI gate', async () => {
  const root = await mkdtemp(join(tmpdir(), 'visual-regression-ci-'))
  const path = '.github/workflows/visual-regression.yml'
  const source = await readFile(path, 'utf8')
  try {
    await mkdir(join(root, '.github/workflows'), { recursive: true })
    await mkdir(join(root, 'scripts/gates'), { recursive: true })
    await symlink(
      join(import.meta.dir, 'visual-regression-ci.gate.ts'),
      join(root, 'scripts/gates/visual-regression-ci.gate.ts')
    )
    await writeFile(join(root, path), source)
    const clean = runFixtureGate(root, ['visual-regression-ci'])
    expect(clean.status, clean.output).toBe(0)
    for (const [needle, replacement, diagnostic] of [
      ['  pull_request:\n', '', 'every pull_request'],
      [
        '  pull_request:\n',
        '  pull_request:\n    branches: [main]\n',
        'every pull_request',
      ],
      ['  merge_group:\n', '', 'every merge_group'],
      ['  workflow_dispatch:\n', '', 'every workflow_dispatch'],
      ["  schedule:\n    - cron: '0 20 * * *'\n", '', 'nightly schedule'],
      ['0 20 * * *', '0 21 * * *', 'nightly schedule'],
      ['on:\n', 'on:\n  push:\n', 'duplicates the main smoke'],
      ['tooltip-heavy-ssr.test.ts', 'unrelated.test.ts', 'missing production hydration'],
      ['[ubuntu-24.04, macos-26]', '[macos-26]', 'missing browser runner'],
      [
        '  v3-ssr-hydration:\n',
        "  v3-ssr-hydration:\n    if: github.ref_name == 'v3-beta'\n",
        'branch-filtered',
      ],
    ]) {
      expect(source).toContain(needle)
      await writeFile(join(root, path), source.replace(needle, replacement))
      const seeded = runFixtureGate(root, ['visual-regression-ci'])
      expect(seeded.status, seeded.output).toBe(1)
      proveGateRejection('visual-regression-ci', clean, seeded, new RegExp(diagnostic))
      expect(seeded.output).toContain(diagnostic)
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
