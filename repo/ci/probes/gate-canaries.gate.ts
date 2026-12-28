import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Gate } from './run'

const gate = {
  name: 'gate-canaries',
  description:
    'Require a successful clean run and a specific seeded rejection for every discovered gate.',
  async run() {
    const dir = 'repo/ci/probes'
    const files = (await readdir(dir)).sort()
    const tests = [...new Bun.Glob('**/*{.test,.self-test}.ts').scanSync(dir)]
      .sort()
      .map((file) => './' + join(dir, file))
    const temp = await mkdtemp(join(tmpdir(), 'thestralui-canaries-'))
    try {
      const receipts = join(temp, 'proven')
      await writeFile(receipts, '')
      if (tests.length) {
        const result = spawnSync(process.execPath, ['test', ...tests], {
          encoding: 'utf8',
          env: { ...process.env, THESTRALUI_CANARY_RECEIPTS: receipts },
          maxBuffer: 16 * 1024 * 1024,
        })
        if (result.error) throw result.error
        if (result.status !== 0) throw Error(result.stderr + result.stdout)
      }
      const proven = new Set((await readFile(receipts, 'utf8')).trim().split('\n'))
      const gates = files.filter((file) => file.endsWith('.gate.ts'))
      const violations = gates
        .filter((file) => !proven.has(file.slice(0, -8)))
        .map((file) => ({
          path: join(dir, file),
          rule: 'missing-canary',
          snippet: file,
        }))
      return {
        violations,
        notes: [
          `${gates.length - violations.length}/${gates.length} gate canaries rejected their seeded input.`,
        ],
      }
    } finally {
      await rm(temp, { recursive: true, force: true })
    }
  },
} satisfies Gate
export default gate

if (import.meta.main) {
  const { violations } = await gate.run()
  for (const v of violations) console.error(v.rule, v.path)
  if (violations.length) process.exitCode = 1
}
