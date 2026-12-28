import { test } from 'bun:test'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { proveGateRejection, runFixtureGate, withGateFixture } from './self-test'

test('Studio rejects a missing browser, check, hydration case or production mode', async () => {
  const name = 'visual-regression-ci'
  const path = 'repo/ci/studio.json'
  const policy = await Bun.file(path).json()
  await withGateFixture('repo/ci/probes/fixtures/source', name, async (root) => {
    async function run(visual: Record<string, unknown>) {
      await writeFile(join(root, path), JSON.stringify({ ...policy, visual }))
      return runFixtureGate(root, [name])
    }
    const clean = await run(policy.visual)
    for (const key of ['browsers', 'checks', 'hydration', 'mode']) {
      const value = key === 'mode' ? 'dev' : policy.visual[key].slice(1)
      const seeded = await run({ ...policy.visual, [key]: value })
      proveGateRejection(
        name,
        clean,
        seeded,
        new RegExp('Invalid Studio visual matrix: ' + key)
      )
    }
  })
})
