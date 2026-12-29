import { expect } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { compare } from '../../../repo/ci/lib/exceptions'
import gate from '../architecture.gate'
import { proveGateRejection, runCanaryProbe } from '../self-test'

export async function assertViolation(
  id: string,
  clean: Record<string, string>,
  seed: Record<string, string>,
  diagnostic: RegExp
) {
  const root = mkdtempSync(join(tmpdir(), 'thestralui-architecture-'))
  function write(files: Record<string, string>) {
    for (const [name, contents] of Object.entries(files)) {
      const path = join(root, name)
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, contents)
    }
  }
  try {
    write({
      'package.json': JSON.stringify({
        workspaces: [
          'packages/integrations/styling/*',
          'packages/ui/*',
          'packages/ui',
          'packages/core',
          'packages/platforms/*',
          'packages/thestralui',
          'devtools/bundlers/*',
          'packages/content/*',
          'apps/harness',
        ],
      }),
      'repo/ci/gates/primitive-owners.json': '[]',
      ...clean,
    })
    const scan = async () =>
      compare((await gate.run(root)).violations, { entries: [] }).new
    expect(await scan()).toEqual([])
    const before = await runCanaryProbe(scan)
    expect(before.status, before.output).toBe(0)
    write(seed)
    const after = await scan()
    const findings = after
      .filter((v) => v.rule === id)
      .map((v) => `${v.path} [${id}] ${v.snippet}`)
    expect(findings.join('\n'), JSON.stringify(after)).toMatch(diagnostic)
    proveGateRejection(
      'architecture',
      before,
      await runCanaryProbe(() => findings),
      diagnostic
    )
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}
