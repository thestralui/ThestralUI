import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import type { Gate } from './run'

export default {
  name: 'conflict-markers',
  description:
    'Reject unresolved Git conflict markers in text files under packages/, apps/ and tests/.',
  async run() {
    const files = existsSync('.git')
      ? ['--untracked']
      : ['--no-index', '--exclude-standard']
    const scan = spawnSync(
      'git',
      [
        'grep',
        ...files,
        '--no-color',
        '--no-column',
        '-I',
        '-n',
        '-z',
        '-E',
        '^(<{7}|>{7})( |$)',
        '--',
        'packages/',
        'apps/',
        'tests/',
      ],
      { encoding: 'utf8' }
    )
    if (scan.error) throw scan.error
    if (scan.stderr.trim() || (scan.status !== 0 && scan.status !== 1))
      throw Error(scan.stderr || 'git grep failed')
    const violations = Array.from(
      scan.stdout.matchAll(/([^\0]+)\0(\d+)\0([^\n]*)\n/g),
      ([, path, line, snippet]) => ({
        path,
        line: Number(line),
        rule: 'conflict-marker',
        snippet,
      })
    )
    return { violations, notes: [] }
  },
} satisfies Gate
