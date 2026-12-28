import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Gate } from './run'

interface Diagnostic {
  code?: string
  filename: string
  message: string
  labels: { span: { offset: number; length: number; line: number } }[]
}

export default {
  name: 'core-lint',
  description: 'Reject new oxlint diagnostics and retire resolved lint exceptions.',
  async run() {
    const bin = join(import.meta.dir, '../../../node_modules/.bin/oxlint')
    const child = Bun.spawn(
      [bin, '-c', '.oxlintrc.json', '--deny-warnings', '-f', 'json'],
      {
        stdout: 'pipe',
        stderr: 'pipe',
      }
    )
    const [stdout, stderr, status] = await Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
      child.exited,
    ])
    if (stderr.trim() || (status !== 0 && status !== 1)) {
      throw Error(stderr || `oxlint exited ${status}`)
    }
    const report = JSON.parse(stdout) as {
      diagnostics: Diagnostic[]
      number_of_files: number
    }
    if (
      !report.number_of_files ||
      !Array.isArray(report.diagnostics) ||
      (status === 1 && !report.diagnostics.length)
    ) {
      throw Error('oxlint returned an incomplete scan')
    }
    const files = new Map<string, Buffer>()
    const violations = report.diagnostics.map(
      ({ code, filename: path, message, labels }) => {
        if (!code || !labels?.length) throw Error(`${path}: ${message}`)
        let source = files.get(path)
        if (!source) {
          source = readFileSync(path)
          files.set(path, source)
        }
        const { line, offset } = labels[0].span
        const start = offset === 0 ? 0 : source.lastIndexOf(10, offset - 1) + 1
        const end = source.indexOf(10, offset)
        const context = source
          .toString('utf8', start, end < 0 ? source.length : end)
          .trim()
        const spans = labels.map(({ span }) =>
          source.toString('utf8', span.offset, span.offset + span.length)
        )
        const snippet = JSON.stringify([context, spans, message])
        return { path, rule: code, line, message, snippet }
      }
    )
    return { violations, notes: [`Scanned ${report.number_of_files} files with oxlint.`] }
  },
} satisfies Gate
