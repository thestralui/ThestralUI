import { lstatSync, readFileSync, readlinkSync } from 'node:fs'
import { join } from 'node:path'
import { parseSync, Visitor } from 'oxc-parser'
import type { Violation } from '../../scripts/lib/exceptions'
import { inspectSecrets, sourceFiles } from './integrity'
import type { Gate } from './run'

function testModifiers(path: string, text: string): Violation[] {
  const findings: Violation[] = []
  const parsed = parseSync(path, text, { sourceType: 'unambiguous' })
  if (parsed.errors.length)
    throw Error(`Cannot parse test file ${path}: ${parsed.errors[0]?.message}`)
  const scopes: Array<{ start: number; end: number; label: string }> = []
  new Visitor({
    IfStatement(node) {
      scopes.push({
        start: node.start,
        end: node.end,
        label: text.slice(node.test.start, node.test.end),
      })
    },
    CallExpression(node) {
      let callee = node.callee
      const members: string[] = []
      while (callee.type === 'MemberExpression') {
        const property = callee.property
        if (!callee.computed && property.type === 'Identifier')
          members.push(property.name)
        else if (property.type === 'Literal') members.push(String(property.value))
        callee = callee.object
      }
      if (
        callee.type !== 'Identifier' ||
        !/^(?:(?:test|it|suite|describe)|[xf](?:it|describe|test))$/.test(callee.name)
      )
        return
      const title = node.arguments[0]
      if (title?.type === 'Literal' && typeof title.value === 'string') {
        scopes.push({ start: node.start, end: node.end, label: title.value })
      }
      if (
        !/^[xf]/.test(callee.name) &&
        !members.some((member) =>
          /^(?:skip|only|todo|fixme|fails|skipIf|runIf)$/.test(member)
        )
      )
        return
      const callback = node.arguments.find(
        (arg) =>
          arg.type === 'ArrowFunctionExpression' || arg.type === 'FunctionExpression'
      )
      findings.push({
        path,
        rule: 'test-modifier',
        snippet: [
          ...scopes
            .filter((scope) => scope.start < node.start && scope.end >= node.end)
            .map((scope) => scope.label),
          text.slice(node.start, callback?.start ?? node.end),
        ].join(' / '),
        line: text.slice(0, node.start).split('\n').length,
        message: 'Focused, skipped or conditional test',
      })
    },
  }).visit(parsed.program)
  return findings
}

export default {
  name: 'source-integrity',
  description: 'Scan tracked and nonignored files for credentials and disabled tests.',
  async run(root = process.cwd()) {
    const paths = sourceFiles(root)
    const violations: Violation[] = []
    for (const path of paths) {
      const file = join(root, path)
      const link = lstatSync(file).isSymbolicLink()
      const bytes = link ? Buffer.from(readlinkSync(file)) : readFileSync(file)
      violations.push(...inspectSecrets(path, bytes.toString('latin1')))
      if (!link && /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(path))
        violations.push(...testModifiers(path, bytes.toString('utf8')))
    }
    return { violations, notes: [`Scanned ${paths.length} files`] }
  },
} satisfies Gate
