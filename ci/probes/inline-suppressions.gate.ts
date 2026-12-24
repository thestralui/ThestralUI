import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { parseSync } from 'oxc-parser'
import type { Violation } from '../../scripts/lib/exceptions'
import type { Gate } from './run'

const directive =
  /(?:^|\n)\s*[*/]*\s*((?:eslint|oxlint)-disable(?:-next-line|-line)?\b|(?:eslint|oxlint)(?=\s+[^\s:*]+\s*:)|@ts-(?:nocheck|ignore|expect-error)\b)/i

function candidateFiles() {
  const mode = existsSync('.git') ? ['--untracked'] : ['--no-index', '--exclude-standard']
  const scan = spawnSync(
    'git',
    [
      'grep',
      ...mode,
      '-IlziE',
      'eslint|oxlint|@ts-',
      '--',
      ...['js', 'jsx', 'cjs', 'mjs', 'ts', 'tsx', 'cts', 'mts'].map((ext) => '*.' + ext),
    ],
    { encoding: 'utf8' }
  )
  if (scan.error) throw scan.error
  if (scan.stderr.trim() || (scan.status !== 0 && scan.status !== 1)) {
    throw Error(scan.stderr || 'Suppression candidate scan failed')
  }
  return scan.stdout.split('\0').filter(Boolean)
}

export default {
  name: 'inline-suppressions',
  description:
    'Require a reviewed exception for inline lint and TypeScript suppressions.',
  async run() {
    const violations: Violation[] = []
    for (const path of candidateFiles()) {
      const source = await readFile(path, 'utf8')
      const { comments, errors } = parseSync(path, source)
      if (errors.length) throw Error(`${path}: ${errors[0].message}`)
      for (const comment of comments) {
        const rule = comment.value.match(directive)?.[1].toLowerCase()
        if (!rule) continue
        const before = source.slice(0, comment.start)
        const after = source.slice(comment.end)
        const target = rule.endsWith('-disable-line')
          ? before.slice(before.lastIndexOf('\n') + 1) + after.split('\n', 1)[0]
          : after
              .replace(/^\s*}\s*(?=\r?\n)/, '')
              .trimStart()
              .split('\n', 1)[0]
        violations.push({
          path,
          line: before.split('\n').length,
          rule,
          snippet: comment.value.trim() + '\n' + target.trim(),
        })
      }
    }
    return { violations, notes: [] }
  },
} satisfies Gate
