import { test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { proveGateRejection } from './self-test'

test('the canary audit rejects a gate after its rejecting test is removed', async () => {
  const root = await mkdtemp(join(tmpdir(), 'thestralui-canary-audit-'))
  const dir = join(root, 'repo/ci/probes')
  const audit = () => {
    const result = spawnSync(
      process.execPath,
      [join(import.meta.dir, 'gate-canaries.gate.ts')],
      { cwd: root, encoding: 'utf8' }
    )
    return { status: result.status, output: result.stderr + result.stdout }
  }
  try {
    await mkdir(dir, { recursive: true })
    await symlink(
      join(import.meta.dir, 'conflict-markers.gate.ts'),
      join(dir, 'conflict-markers.gate.ts')
    )
    const nested = join(dir, 'lane/example.self-test.ts')
    await mkdir(join(dir, 'lane'))
    await writeFile(
      nested,
      `
      import { test } from 'bun:test'
      import { appendFile } from 'node:fs/promises'
      import { join } from 'node:path'
      import { assertGateFails } from ${JSON.stringify(join(import.meta.dir, 'self-test.ts'))}
      test('conflict marker canary', () => assertGateFails(
        ${JSON.stringify(join(import.meta.dir, 'fixtures/source'))}, 'conflict-markers',
        root => appendFile(join(root, 'code/example.ts'), '<<<<<<< local\\n'), /new .*conflict-marker/
      ))
    `
    )
    const clean = audit()
    await rm(nested)
    proveGateRejection(
      'gate-canaries',
      clean,
      audit(),
      /missing-canary repo\/ci\/probes\/conflict-markers\.gate\.ts/
    )
  } finally {
    await rm(root, { recursive: true, force: true })
  }
  // Two audits, each running a nested bun test of a gate canary: seconds apiece on a loaded host.
}, 60_000)
