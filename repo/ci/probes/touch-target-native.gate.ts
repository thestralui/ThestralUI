import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Gate } from './run'

export default {
  name: 'touch-target-native',
  description:
    'Render compact ThestralUI controls and enforce a 44-point native hit area.',
  async run() {
    const dir = await mkdtemp(join(tmpdir(), 'a11y-device-targets-native-targets-'))
    const report = join(dir, 'findings.json')
    const file = 'TouchTarget.native.test.tsx'
    try {
      const suite = spawnSync(
        'bun',
        [
          'x',
          '--no-install',
          'vitest',
          'run',
          '--config',
          '../../packages/vite-plugin-internal/src/vite.config.ts',
          file,
        ],
        {
          cwd: 'code/ui/components-test',
          env: {
            ...process.env,
            THESTRALUI_TARGET: 'native',
            A11Y_DEVICE_TARGETS_NATIVE_FINDINGS: report,
          },
          encoding: 'utf8',
        }
      )
      if (suite.error) throw suite.error
      if (suite.status !== 0) {
        const reason = suite.signal ?? `exit ${suite.status}`
        const output = [suite.stdout.trim(), suite.stderr.trim()].filter(Boolean)
        throw Error([`Vitest failed for ${file} (${reason})`, ...output].join('\n'))
      }
      return {
        violations: JSON.parse(await readFile(report, 'utf8')),
        notes: ['35 native control frames and one seeded regression'],
      }
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  },
} satisfies Gate
