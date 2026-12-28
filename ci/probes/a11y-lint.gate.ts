import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, extname, join } from 'node:path'
import { globSync } from 'glob'
import { parseSync, Visitor } from 'oxc-parser'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'

const config = join(import.meta.dir, 'a11y.oxlintrc.json')
const oxlint = join(import.meta.dir, '../../node_modules/.bin/oxlint')
const targets = [
  '{code/{core,ui,packages}/*,devtools/**,tests/compiler/*,packages/content/*,packages/content/fonts/*}/src/**/*.{tsx,jsx,js}',
  'apps/harness/src/**/*.{tsx,jsx,js}',
  'apps/expo-go/**/*.{tsx,jsx,js}',
  'docs/reference/**/*.mdx',
]

interface Source {
  path: string
  text: string
  firstLine: number
}

function exampleSource(body: string) {
  if (!parseSync('example.tsx', body).errors.length) return body
  const start = body.search(/^<(?=[A-Za-z>])/m)
  if (start < 0) return body
  // Preserve declarations and sibling labels when the surrounding JSX return was omitted.
  const fragment = body.slice(0, start) + ';<>' + body.slice(start) + '</>'
  const parsed = parseSync('example.tsx', fragment)
  const last = parsed.program.body.at(-1)
  if (
    !parsed.errors.length &&
    last?.type === 'ExpressionStatement' &&
    last.expression.type === 'JSXFragment' &&
    last.expression.children.every(
      (child) =>
        child.type !== 'JSXText' ||
        child.value
          .split('\n')
          .every((line) => !line.trim() || line.trim().startsWith('//'))
    )
  ) {
    return fragment
  }
  // Mixed code and standalone JSX examples often omit statement separators.
  const separated = body.replace(/^<(?=[A-Za-z>])/gm, ';<')
  return parseSync('example.tsx', separated).errors.length ? body : separated
}

// Documentation fences are independent examples. Keep their original line numbers.
function* examples(path: string, text: string): Generator<Source> {
  const lines = text.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const fence = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(lines[i])
    if (!fence) continue
    const first = i + 1
    const closing = new RegExp(
      '^ {0,3}' + fence[1][0] + '{' + fence[1].length + ',}\\s*$'
    )
    while (++i < lines.length && !closing.test(lines[i])) {}
    const language = fence[2].trim().split(/\s+/)[0]
    if (!['js', 'javascript', 'jsx', 'ts', 'typescript', 'tsx', ''].includes(language))
      continue
    const body = lines.slice(first, i).join('\n')
    if (!/<[A-Za-z>]/.test(body)) continue
    yield { path, text: exampleSource(body), firstLine: first + 1 }
  }
}

function neutralizeDirectives(
  source: Source,
  file: string,
  rules: Set<string>,
  violations: Violation[]
) {
  let text = source.text
  if (!/(?:ox|es)lint-disable/.test(text)) return text
  for (const comment of parseSync(file, text).comments) {
    const directive = /^\s*((?:ox|es)lint-disable(?:-next-line|-line)?)\b([\s\S]*)$/.exec(
      comment.value
    )
    if (!directive) continue
    const names = directive[2]
      .split(/\s*--/)[0]
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
    if (
      !names.length ||
      names.some((rule) => rules.has(rule) || /^(?:jsx-a11y|local)\//.test(rule))
    ) {
      violations.push({
        path: source.path,
        line: source.firstLine + text.slice(0, comment.start).split('\n').length - 1,
        rule: 'a11y-inline-disable',
        snippet: comment.value.trim(),
        message: 'Use a fingerprinted exception for an accessibility finding.',
      })
    }
    // A grandfathered directive must never hide a new finding. Preserve span offsets.
    const start = comment.start + 2 + comment.value.indexOf(directive[1])
    text =
      text.slice(0, start) +
      ' '.repeat(directive[1].length) +
      text.slice(start + directive[1].length)
  }
  return text
}

interface Diagnostic {
  filename: string
  code?: string
  severity: string
  message: string
  labels: { span: { offset: number; length: number; line: number } }[]
}

function report(
  source: Source,
  file: string,
  diagnostics: Diagnostic[],
  violations: Violation[]
) {
  const bytes = Buffer.from(source.text)
  const openings: { start: number; end: number; scope: string }[] = []
  const names: string[] = []
  new Visitor({
    FunctionDeclaration(node) {
      names.push(node.id?.name ?? '')
    },
    'FunctionDeclaration:exit'() {
      names.pop()
    },
    VariableDeclarator(node) {
      names.push(node.id.type === 'Identifier' ? node.id.name : '')
    },
    'VariableDeclarator:exit'() {
      names.pop()
    },
    JSXOpeningElement(node) {
      openings.push({
        start: node.start,
        end: node.end,
        scope: names.filter(Boolean).join('.'),
      })
    },
  }).visit(parseSync(file, source.text).program)
  for (const { code, severity, message, labels } of diagnostics) {
    const span = labels[0]?.span
    if (!span) throw Error(source.path + ': ' + message)
    const rule = /^(jsx-a11y|local)\(([^)]+)\)$/.exec(code ?? '')
    if (!rule && (!source.path.endsWith('.mdx') || (code && !code.startsWith('TS('))))
      throw Error(source.path + ': ' + message)
    if (rule && severity !== 'error')
      throw Error(code + ' must be configured as an error')
    // Oxlint spans are UTF-8 byte offsets. Parser spans index JavaScript strings.
    const start = bytes.toString('utf8', 0, span.offset).length
    const opening = openings.findLast((node) => node.start <= start && start < node.end)
    const detail = bytes.toString('utf8', span.offset, span.offset + span.length)
    let snippet = rule ? detail : source.text
    if (rule && opening) {
      const element = source.text.slice(
        opening.start,
        Math.max(opening.end, start + detail.length)
      )
      snippet = opening.scope ? opening.scope + '\n' + element : element
    }
    violations.push({
      path: source.path,
      line: source.firstLine + span.line - 1,
      rule: rule ? rule[1] + '/' + rule[2] : 'a11y-example-parse',
      snippet,
      message,
    })
  }
}

export default {
  name: 'a11y-lint',
  description:
    'Check web JSX and documentation examples against the ThestralUI accessibility policy.',
  async run() {
    const paths = globSync(targets, {
      nodir: true,
      ignore: [
        '**/{node_modules,dist,vendor}/**',
        '**/*.{native,ios,android}.{js,jsx,tsx}',
      ],
    }).sort()
    if (!paths.length) throw Error('No web source files found')
    const violations: Violation[] = []
    const rules = new Set(
      Object.keys(JSON.parse(readFileSync(config, 'utf8')).rules).flatMap((rule) => [
        rule,
        rule.split('/').pop()!,
      ])
    )
    const scratch = mkdtempSync(join(tmpdir(), 'thestralui-a11y-'))
    const sources = new Map<string, Source>()
    try {
      for (const path of paths) {
        const text = readFileSync(path, 'utf8')
        const docs = path.endsWith('.mdx')
        for (const source of docs
          ? examples(path, text)
          : [{ path, text, firstLine: 1 }]) {
          const file = sources.size + (docs ? '.tsx' : extname(path))
          sources.set(file, source)
          writeFileSync(
            join(scratch, file),
            neutralizeDirectives(source, file, rules, violations)
          )
        }
      }
      const run = spawnSync(
        oxlint,
        ['-c', config, '--disable-nested-config', '-f', 'json', '.'],
        {
          cwd: scratch,
          encoding: 'utf8',
          maxBuffer: 32 * 1024 * 1024,
        }
      )
      if (run.error) throw run.error
      if (run.status !== 0 && run.status !== 1)
        throw Error(run.stderr || 'oxlint terminated')
      if (!run.stdout.trimStart().startsWith('{'))
        throw Error(run.stderr || run.stdout || 'Missing oxlint report')
      const result = JSON.parse(run.stdout) as {
        diagnostics: Diagnostic[]
        number_of_files: number
      }
      if (
        result.number_of_files !== sources.size ||
        (run.status === 1 && !result.diagnostics.length)
      )
        throw Error(run.stderr || 'Incomplete accessibility lint scan')
      const grouped = Map.groupBy(result.diagnostics, (diagnostic) =>
        basename(diagnostic.filename)
      )
      for (const [file, items] of grouped) {
        const source = sources.get(file)
        if (!source) throw Error('Unknown diagnostic file ' + file)
        report(source, file, items, violations)
      }
      violations.sort(
        (a, b) =>
          a.path.localeCompare(b.path) ||
          a.line! - b.line! ||
          a.rule.localeCompare(b.rule)
      )
      return {
        violations,
        notes: [
          `Checked ${sources.size} JSX sources and examples from ${paths.length} files.`,
        ],
      }
    } finally {
      rmSync(scratch, { recursive: true, force: true })
    }
  },
} satisfies Gate
