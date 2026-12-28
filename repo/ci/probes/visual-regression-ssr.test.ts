import { expect, test } from 'bun:test'
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { proveGateRejection, runFixtureGate } from './self-test'

const gate = 'visual-regression-ssr'
const fixture = 'repo/ci/probes/fixtures/visual-regression-ssr'

for (const [id, original, mutation, diagnostic] of [
  ['T-40', 'defaultTheme={request.theme}', 'defaultTheme="light"', 'server theme'],
  ['T-51', 'ref={input}', 'ref={undefined}', 'hydrated field ref'],
]) {
  test(`${id} rejects a seeded request isolation violation`, async () => {
    const root = await mkdtemp(join(tmpdir(), 'visual-regression-ssr-'))
    try {
      await mkdir(join(root, 'repo/ci/probes'), { recursive: true })
      await cp(fixture, join(root, fixture), { recursive: true })
      await symlink(join(process.cwd(), 'node_modules'), join(root, 'node_modules'))
      await symlink(
        join(import.meta.dir, gate + '.gate.ts'),
        join(root, 'repo/ci/probes', gate + '.gate.ts')
      )
      if (await Bun.file(`repo/ci/baselines/${gate}.json`).exists()) {
        await mkdir(join(root, 'repo/ci/baselines'), { recursive: true })
        await cp(
          `repo/ci/baselines/${gate}.json`,
          join(root, 'repo/ci/baselines', gate + '.json')
        )
      }
      const clean = runFixtureGate(root, [gate])
      expect(clean.status, clean.output).toBe(0)
      const app = join(root, fixture, 'fields.tsx')
      const source = await readFile(app, 'utf8')
      expect(source).toContain(original)
      await writeFile(app, source.replace(original, mutation))
      const result = runFixtureGate(root, [gate])
      expect(result.status, result.output).toBe(1)
      proveGateRejection(gate, clean, result, new RegExp(diagnostic))
      expect(result.output).toContain(diagnostic)
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  }, 60_000)
}
