import { readFileSync } from 'node:fs'
import { globSync } from 'glob'
import { parseSync, Visitor, type Node } from 'oxc-parser'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'

const families = new Set(['body', 'heading', 'mono', 'inherit'])
function key(node: Node) {
  if (node.type === 'Identifier' || node.type === 'JSXIdentifier') return node.name
  if (node.type === 'Literal') return String(node.value)
}

export function typographyViolations(path: string, source: string) {
  const violations: Violation[] = []
  const bindings = new Map<string, Node>()
  function report(index: number, snippet: string) {
    violations.push({
      path,
      rule: 'use-type-token',
      line: source.slice(0, index).split('\n').length,
      snippet,
    })
  }
  function inspect(name: string | undefined, node: Node, seen = new Set<Node>()) {
    if ((name !== 'fontFamily' && name !== 'fontSize') || seen.has(node)) return
    seen.add(node)
    if (node.type === 'JSXExpressionContainer') inspect(name, node.expression, seen)
    if (node.type === 'Identifier' && bindings.has(node.name))
      inspect(name, bindings.get(node.name)!, seen)
    if (node.type === 'ConditionalExpression') {
      inspect(name, node.consequent, seen)
      inspect(name, node.alternate, seen)
    }
    if (node.type === 'LogicalExpression') {
      inspect(name, node.left, seen)
      inspect(name, node.right, seen)
    }
    const value =
      node.type === 'Literal'
        ? node.value
        : node.type === 'TemplateLiteral' && !node.expressions.length
          ? node.quasis[0].value.cooked
          : undefined
    // Named size rungs (including string keys like "7") resolve through the configured font.
    if (
      typeof value === 'number' ||
      (typeof value === 'string' &&
        (name === 'fontFamily'
          ? !families.has(value) && !value.startsWith('$') && !value.startsWith('var(')
          : /^[-+.\d]+(?:px|r?em|pt|%)$/i.test(value)))
    )
      report(node.start, name + ': ' + source.slice(node.start, node.end))
  }
  // Also inspect stylesheet templates and plain CSS. A font shorthand can set size and family together.
  for (const match of source.matchAll(
    /(?:^|[;{])\s*(font(?:-size|-family)?)\s*:\s*([^;}`\n]+)/gm
  )) {
    const value = match[2].trim()
    if (
      /\d(?:px|pt|r?em)\b/i.test(value) ||
      (match[1] === 'font-family' && !/^(inherit|var\(|\$\{)/.test(value))
    )
      report(match.index!, match[0].trim())
  }
  if (/\.(?:swift|kt|xml)$/.test(path)) {
    for (const match of source.matchAll(
      /(?:systemFont\(ofSize:\s*|fontSize\s*[:=]\s*|setTextSize\((?:[^,()]+,\s*)?|android:textSize=["'])(\d+(?:\.\d+)?)(?![a-zA-Z_])|android:fontFamily=["'](?![@?])[^"']+["']/g
    )) {
      report(match.index!, match[0])
    }
    return violations
  }
  if (path.endsWith('.css')) return violations
  const parsed = parseSync(path, source)
  if (parsed.errors.length) throw Error(path + ': ' + parsed.errors[0].message)
  new Visitor({
    VariableDeclarator(node) {
      if (node.id.type === 'Identifier' && node.init)
        bindings.set(node.id.name, node.init)
    },
  }).visit(parsed.program)
  new Visitor({
    Property(node) {
      inspect(key(node.key), node.value)
    },
    AssignmentExpression(node) {
      if (node.left.type === 'MemberExpression')
        inspect(key(node.left.property), node.right)
    },
    JSXAttribute(node) {
      if (node.value) inspect(key(node.name), node.value)
    },
  }).visit(parsed.program)
  return violations
}

export default {
  name: 'typography',
  description: 'Require theme font tokens in component sizes and families.',
  async run() {
    const paths = globSync(
      [
        'packages/ui/src/**/*.{js,jsx,ts,tsx,css}',
        'packages/**/src/**/*.{jsx,tsx}',
        'devtools/**/src/**/*.{jsx,tsx}',
        'packages/integrations/*/*/ios/**/*.swift',
        'packages/integrations/*/*/android/src/main/**/*.{kt,xml}',
        'packages/{thestralui/src/setup/styling/views,ui/src/styling,platforms/web/src/rendering}/**/*.{ts,tsx}',
      ],
      {
        ignore: [
          '**/{node_modules,dist,build,__tests__,tests,__fixtures__,fixtures}/**',
          '**/*.{d,test,spec}.ts',
          '**/*.test.tsx',
        ],
      }
    ).sort()
    if (
      !paths.includes('packages/ui/src/components/surfaces/glass/glass.parts.native.tsx')
    )
      throw Error('Missing component sources')
    return {
      violations: paths.flatMap((path) =>
        typographyViolations(path, readFileSync(path, 'utf8'))
      ),
      notes: [`Scanned ${paths.length} component modules`],
    }
  },
} satisfies Gate
