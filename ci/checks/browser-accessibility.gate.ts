import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Violation } from '../../scripts/lib/exceptions'
import type { Gate } from './run'

export default {
  name: 'browser-accessibility',
  description: 'Exercise test-app accessibility and interaction in headless Playwright.',
  async run() {
    const temp = await mkdtemp(join(tmpdir(), 'thestralui-a11y-device-targets-'))
    try {
      const dir = join(temp, 'findings')
      await mkdir(dir)
      const args = ['run', 'test:a11y', '--output', join(temp, 'results')]
      const project = process.env.A11Y_PROJECT
      if (project) args.push('--project', project)
      const run = spawnSync('bun', args, {
        cwd: 'code/test-app',
        env: { ...process.env, A11Y_FINDINGS_DIR: dir },
        stdio: 'inherit',
      })
      if (run.error) throw run.error
      if (run.status !== 0) throw Error(`Playwright failed (${run.signal ?? run.status})`)
      const files = await readdir(dir)
      if (!files.length) throw Error('Playwright produced no accessibility measurements')
      const violations: Violation[] = []
      for (const file of files) {
        violations.push(...JSON.parse(await readFile(join(dir, file), 'utf8')))
      }
      violations.sort(
        (a, b) =>
          a.path.localeCompare(b.path) ||
          a.rule.localeCompare(b.rule) ||
          a.snippet.localeCompare(b.snippet)
      )
      return {
        violations,
        notes: [`${files.length} measurements (${project || 'all engines'})`],
      }
    } finally {
      await rm(temp, { recursive: true, force: true })
    }
  },
} satisfies Gate
