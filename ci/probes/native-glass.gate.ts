import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'glob'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'

const runner = join(import.meta.dir, '../../node_modules/.bin/oxlint')
const config = join(import.meta.dir, 'native-glass.oxlintrc.json')

export default {
  name: 'native-glass',
  description:
    'Require iOS glass controls to own their material, interaction and content.',
  async run() {
    const files = globSync(
      [
        '{code/{core,ui,packages}/*,devtools/**,tests/compiler/*,packages/content/*,packages/content/fonts/*}/src/**/*.{tsx,jsx,ts,js}',
        'apps/harness/src/**/*.{tsx,jsx,ts,js}',
      ],
      {
        nodir: true,
        ignore: ['**/node_modules/**', '**/*.{d,test,spec}.{ts,tsx,js,jsx}'],
      }
    )
    // Metro prefers iOS, then native, then shared sources.
    const iosFiles = new Map<string, { file: string; priority: number }>()
    for (const file of files.sort()) {
      const suffix = /(?:\.(android|web|ios|native))?\.[jt]sx?$/.exec(file)!
      if (suffix[1] === 'web' || suffix[1] === 'android') continue
      const priority = suffix[1] === 'ios' ? 2 : suffix[1] === 'native' ? 1 : 0
      const base = file.slice(0, suffix.index)
      if ((iosFiles.get(base)?.priority ?? -1) < priority)
        iosFiles.set(base, { file, priority })
    }
    if (!iosFiles.size) throw Error('No iOS source modules found')
    // Scan every selected source, including consumers outside the material package.
    const paths = [...iosFiles.values()].map(({ file }) => file)
    const violations: Violation[] = []
    for (let start = 0; start < paths.length; start += 200) {
      const batch = paths.slice(start, start + 200)
      const scan = spawnSync(
        runner,
        ['--disable-nested-config', '--no-ignore', '-c', config, '-f', 'json', ...batch],
        { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }
      )
      if (scan.error) throw scan.error
      if (scan.status !== 0 && scan.status !== 1)
        throw Error(scan.stderr || 'Could not lint iOS source')
      const result = JSON.parse(scan.stdout) as {
        number_of_files: number
        diagnostics: {
          filename: string
          code?: string
          message: string
          labels: { span: { line: number } }[]
        }[]
      }
      if (
        result.number_of_files !== batch.length ||
        (scan.status === 1 && !result.diagnostics.length)
      )
        throw Error('Incomplete iOS source scan')
      for (const issue of result.diagnostics) {
        if (issue.code !== 'thestralui(no-layered-glass)')
          throw Error(issue.filename + ': ' + issue.message)
        const line = issue.labels[0].span.line
        violations.push({
          path: issue.filename,
          line,
          rule: 'no-layered-glass',
          snippet: readFileSync(issue.filename, 'utf8').split('\n')[line - 1],
          message: issue.message,
        })
      }
    }
    const notes = [`Checked ${paths.length} iOS source modules.`]
    if (!violations.length) {
      const tests = spawnSync(process.execPath, ['run', 'test:native-glass'], {
        cwd: 'code/ui/components-test',
        stdio: 'inherit',
      })
      if (tests.error) throw tests.error
      if (tests.status !== 0) throw Error('Native glass render tests failed')
      notes.push('The native glass render tests passed.')
    }
    return { violations, notes }
  },
} satisfies Gate
