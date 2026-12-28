import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runFixtureGate } from './self-test'

test('the workflow prefix runs every matching gate and propagates a failure', async () => {
  const root = await mkdtemp(join(tmpdir(), 'gate-prefix-'))
  try {
    const dir = join(root, 'repo/ci/probes')
    await mkdir(dir, { recursive: true })
    for (const name of [
      'api-public-contracts-one',
      'api-public-contracts-two',
      'arch-boundaries-three',
    ]) {
      const violations =
        name === 'api-public-contracts-two'
          ? [{ path: 'fixture.ts', rule: 'seed', snippet: 'two' }]
          : []
      await writeFile(
        join(dir, name + '.gate.ts'),
        `export default { name:${JSON.stringify(name)},description:'fixture',async run(){return {notes:[],violations:${JSON.stringify(violations)}}}}`
      )
    }
    const result = runFixtureGate(root, ['--prefix', 'api-public-contracts-'])
    expect(result.status, result.output).toBe(1)
    expect(result.output).toContain('PASS api-public-contracts-one')
    expect(result.output).toContain('FAIL api-public-contracts-two')
    expect(result.output).toContain('2 gates run, 1 failures')
    expect(result.output).not.toContain('arch-boundaries-three')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
