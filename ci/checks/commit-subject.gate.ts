import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import type { Gate } from './run'

export default {
  name: 'commit-subject',
  description:
    'Exercise the opt-in commit-msg hook against valid and invalid first lines.',
  async run(root = process.cwd()) {
    const path = '.githooks/commit-msg'
    const temp = await mkdtemp(join(tmpdir(), 'thestralui-subject-'))
    try {
      const cases = [
        ['fix(core): render styles', 0],
        ['feat!: change API', 0],
        ['site: document API', 0],
        ['misc edits\n\nfix: message body', 1],
        ['fix(core):  extra space', 1],
        ['', 1],
      ] as const
      const rows = await Promise.all(
        cases.map(async ([subject, status], index) => {
          const file = join(temp, String(index))
          await writeFile(file, subject + '\n')
          const actual = await Bun.spawn([resolve(root, path), file], {
            stdout: 'ignore',
            stderr: 'ignore',
          }).exited
          if (actual !== status)
            return { path, rule: 'commit-subject', snippet: JSON.stringify(subject) }
        })
      )
      const violations = rows.filter((row) => row !== undefined)
      return {
        violations,
        notes: ['Exercised the executable hook with six message files'],
      }
    } finally {
      await rm(temp, { recursive: true, force: true })
    }
  },
} satisfies Gate
