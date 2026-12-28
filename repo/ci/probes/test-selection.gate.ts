import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { parseSync, Visitor, type Expression, type IfStatement } from 'oxc-parser'
import type { Violation } from '../../scripts/lib/exceptions'
import type { Gate } from './run'

const modifiers = new Set([
  'only',
  'skip',
  'todo',
  'fixme',
  'fails',
  'fail',
  'skipIf',
  'runIf',
])
const shorthand = new Set([
  'fit',
  'ftest',
  'fdescribe',
  'fsuite',
  'xit',
  'xtest',
  'xdescribe',
  'xsuite',
])
const optionModifiers = new Set(['only', 'skip', 'todo', 'fails'])
const runtimeModifiers = new Set(['skip', 'fixme', 'fail'])
const roots = new Set(['it', 'test', 'suite', 'describe', ...shorthand])
const selectionToken = new RegExp(`\\b(?:${[...modifiers, ...shorthand].join('|')})\\b`)

function keyName(
  key: { type: string; name?: unknown; value?: unknown },
  computed: boolean
) {
  if (!computed && key.type === 'Identifier' && typeof key.name === 'string')
    return key.name
  if (key.type === 'Literal' && typeof key.value === 'string') return key.value
}

function scanTest(path: string, source: string): Violation[] {
  const parsed = parseSync(path, source, { sourceType: 'unambiguous' })
  if (parsed.errors.length) throw Error(`${path}: ${parsed.errors[0].message}`)
  // Avoid materializing large ASTs unless a selector or escaped spelling could occur.
  if (!selectionToken.test(source) && !source.includes('\\')) return []
  const aliases = new Map<string, string[]>()
  for (const node of parsed.program.body) {
    if (node.type !== 'ImportDeclaration') continue
    for (const spec of node.specifiers) {
      if (
        spec.type === 'ImportSpecifier' &&
        spec.imported.type === 'Identifier' &&
        roots.has(spec.imported.name)
      ) {
        aliases.set(spec.local.name, [spec.imported.name])
      } else if (spec.type === 'ImportNamespaceSpecifier') {
        aliases.set(spec.local.name, [])
      }
    }
  }

  function members(node: Expression): string[] {
    switch (node.type) {
      case 'Identifier':
        return aliases.get(node.name) ?? [node.name]
      case 'MemberExpression': {
        return [...members(node.object), keyName(node.property, node.computed) ?? '']
      }
      case 'CallExpression':
        return members(node.callee)
      case 'TaggedTemplateExpression':
        return members(node.tag)
      case 'ParenthesizedExpression':
      case 'ChainExpression':
      case 'TSNonNullExpression':
      case 'TSAsExpression':
      case 'TSInstantiationExpression':
        return members(node.expression)
      default:
        return []
    }
  }

  const violations: Violation[] = []
  const reported = new Set<number>()
  const guards: IfStatement[] = []
  const scopes: {
    start: number
    end: number
    signature: string
    context: Map<string, string>
  }[] = []
  function selector(chain: string[]) {
    if (roots.has(chain[0]))
      return chain.find((name) => modifiers.has(name) || shorthand.has(name))
    const binding = scopes.at(-1)?.context.get(chain[0])
    if (binding === 'context' && chain.length === 2 && runtimeModifiers.has(chain[1]))
      return chain[1]
    if (chain.length === 1 && binding && runtimeModifiers.has(binding)) return binding
  }

  function report(modifier: string | undefined, start: number, signature: string) {
    if (reported.has(start) || !modifier) return
    reported.add(start)
    violations.push({
      path,
      line: source.slice(0, start).split('\n').length,
      rule: 'test-selection/' + modifier,
      snippet: [
        ...scopes.map((scope) => scope.signature),
        ...guards.map((guard) => {
          const condition = source.slice(guard.test.start, guard.test.end)
          return guard.alternate && start >= guard.alternate.start
            ? `else of (${condition})`
            : `if (${condition})`
        }),
        signature,
      ].join(' > '),
    })
  }

  new Visitor({
    IfStatement(node) {
      guards.push(node)
    },
    'IfStatement:exit'() {
      guards.pop()
    },
    VariableDeclarator(node) {
      if (node.id.type !== 'Identifier' || !node.init) return
      const chain = members(node.init)
      if (roots.has(chain[0])) aliases.set(node.id.name, chain)
    },
    CallExpression(node) {
      const chain = members(node.callee)
      let modifier = selector(chain)
      if (!modifier && !roots.has(chain[0])) return
      const options = node.arguments[1]
      if (options?.type === 'ObjectExpression' && !modifier) {
        for (const prop of options.properties) {
          if (prop.type !== 'Property') continue
          const key = keyName(prop.key, prop.computed)
          if (
            key &&
            optionModifiers.has(key) &&
            !(prop.value.type === 'Literal' && !prop.value.value)
          ) {
            modifier = key
            break
          }
        }
      }
      const last = node.arguments.at(-1)
      const callback =
        last?.type === 'ArrowFunctionExpression' || last?.type === 'FunctionExpression'
      const args = callback ? node.arguments.slice(0, -1) : node.arguments
      const signature =
        source.slice(node.callee.start, node.callee.end) +
        '(' +
        args.map((arg) => source.slice(arg.start, arg.end)).join(', ') +
        ')'
      report(modifier, node.start, signature)
      if (callback) {
        const context = new Map<string, string>()
        // Vitest passes TestContext first (second for .for); Playwright passes TestInfo second.
        // .each passes row values, which may have unrelated methods named skip.
        if (!chain.includes('each')) {
          for (const param of last.params.slice(chain.includes('for') ? 1 : 0, 2)) {
            if (param.type === 'Identifier') context.set(param.name, 'context')
            if (param.type === 'ObjectPattern') {
              for (const prop of param.properties) {
                if (prop.type !== 'Property' || prop.value.type !== 'Identifier') continue
                const key = keyName(prop.key, prop.computed)
                if (key && runtimeModifiers.has(key)) context.set(prop.value.name, key)
              }
            }
          }
        }
        scopes.push({ start: node.start, end: node.end, signature, context })
      }
    },
    'CallExpression:exit'(node) {
      if (scopes.at(-1)?.end === node.end && scopes.at(-1)?.start === node.start)
        scopes.pop()
    },
    MemberExpression(node) {
      // Also catch a detached modifier, e.g. choosing between it and it.skip.
      report(selector(members(node)), node.start, source.slice(node.start, node.end))
    },
  }).visit(parsed.program)
  return violations
}

function scanInstrumentation(path: string, source: string): Violation[] {
  const disabled = /@(?:[\w.]+\.)?(?:Ignore|Suppress|SdkSuppress)\b|\bassume\w+\s*\(/g
  return Array.from(source.matchAll(disabled), (match) => ({
    path,
    line: source.slice(0, match.index).split('\n').length,
    rule: 'test-selection/disabled-instrumentation',
    snippet: match[0],
  }))
}

export default {
  name: 'test-selection',
  description: 'Reject focused or disabled cases in test sources.',
  async run() {
    const mode = existsSync('.git')
      ? ['--untracked']
      : ['--no-index', '--exclude-standard']
    const files = spawnSync(
      'git',
      [
        'grep',
        ...mode,
        '-Ilz',
        '-e',
        '^',
        '--',
        '*.test.*',
        '*.spec.*',
        '*.test-d.*',
        '*.e2e.*',
        '*/src/androidTest/java/*Test.java',
        '*/__tests__/*',
        '__tests__/*',
      ],
      { encoding: 'utf8' }
    )
    if (files.error) throw files.error
    if (files.stderr.trim() || (files.status !== 0 && files.status !== 1)) {
      throw Error(files.stderr || 'test source discovery failed')
    }
    const paths = files.stdout
      .split('\0')
      .filter(
        (path) =>
          (/\.[cm]?[jt]sx?$/.test(path) && !path.endsWith('.d.ts')) ||
          path.endsWith('Test.java')
      )
    return {
      violations: paths.flatMap((path) => {
        const scan = path.endsWith('Test.java') ? scanInstrumentation : scanTest
        return scan(path, readFileSync(path, 'utf8'))
      }),
      notes: [`Scanned ${paths.length} test source files.`],
    }
  },
} satisfies Gate
