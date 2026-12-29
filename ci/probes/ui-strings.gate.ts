import type { NodePath, types as Babel } from '@babel/core'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'

const buildRequire = createRequire(
  new URL('../../devtools/package-build/package.json', import.meta.url)
)
const {
  parseSync,
  traverse,
  types: t,
} = buildRequire('@babel/core') as typeof import('@babel/core')

const textProps = new Set([
  'aria-label',
  'accessibilityLabel',
  'title',
  'placeholder',
  'children',
  'label',
])
type Path = NodePath<Babel.Node | null | undefined>

function propName(key: Babel.Node, computed = false) {
  if (t.isStringLiteral(key)) return key.value
  if (!computed && (t.isIdentifier(key) || t.isJSXIdentifier(key))) return key.name
  return ''
}

function scan(path: string, source: string, violations: Violation[]) {
  const ast = parseSync(source, {
    filename: path,
    babelrc: false,
    configFile: false,
    sourceType: 'unambiguous',
    parserOpts: {
      plugins: /\.[cm]?ts$/.test(path) ? ['typescript'] : ['jsx', 'typescript'],
    },
  })
  if (!ast) throw Error(`Could not parse ${path}`)
  const checked = new Set<Babel.Node>()

  function report(prop: string, node: Babel.Node, text: string) {
    if (!text.trim()) return
    violations.push({
      path,
      rule: 'literal-' + prop,
      line: node.loc?.start.line,
      snippet: source.slice(node.start!, node.end!).trim(),
    })
  }

  // Resolve same-file constant bindings. Calls and imports may return translated or caller-owned text.
  function value(prop: string, expression: Path | Path[]) {
    if (Array.isArray(expression)) {
      for (const item of expression) value(prop, item)
      return
    }
    const resolved = expression.resolve()
    const node = resolved.node
    if (!node || checked.has(node)) return
    checked.add(node)
    if (t.isJSXText(node) || t.isStringLiteral(node)) {
      report(prop, node, node.value)
    } else if (resolved.isTemplateLiteral()) {
      if (resolved.node.quasis.some((part) => part.value.raw.trim())) {
        report(prop, node, source.slice(node.start!, node.end!))
      }
      value(prop, resolved.get('expressions'))
    } else if (resolved.isConditionalExpression()) {
      value(prop, resolved.get('consequent'))
      value(prop, resolved.get('alternate'))
    } else if (
      resolved.isLogicalExpression() ||
      resolved.isBinaryExpression({ operator: '+' })
    ) {
      if (resolved.node.operator !== '&&') value(prop, resolved.get('left'))
      value(prop, resolved.get('right'))
    } else if (
      resolved.isJSXExpressionContainer() ||
      resolved.isParenthesizedExpression() ||
      resolved.isTSAsExpression() ||
      resolved.isTSSatisfiesExpression() ||
      resolved.isTSNonNullExpression() ||
      resolved.isTSTypeAssertion()
    ) {
      value(prop, resolved.get('expression'))
    } else if (resolved.isArrayExpression()) {
      value(prop, resolved.get('elements'))
    }
  }

  const spreadObjects = new Set<Babel.Node>()
  function props(expression?: Path) {
    const resolved = expression?.resolve()
    if (resolved?.isTSAsExpression() || resolved?.isTSSatisfiesExpression()) {
      return props(resolved.get('expression') as NodePath)
    }
    if (!resolved?.isObjectExpression() || spreadObjects.has(resolved.node)) return
    spreadObjects.add(resolved.node)
    for (const property of resolved.get('properties')) {
      if (property.isSpreadElement()) props(property.get('argument'))
      if (!property.isObjectProperty()) continue
      const name = propName(property.node.key, property.node.computed)
      if (textProps.has(name)) value(name, property.get('value'))
    }
  }

  traverse(ast, {
    JSXElement(element) {
      if (!t.isJSXIdentifier(element.node.openingElement.name, { name: 'style' }))
        value('children', element.get('children'))
    },
    JSXFragment: (fragment) => value('children', fragment.get('children')),
    JSXAttribute(attr) {
      const name = propName(attr.node.name)
      if (textProps.has(name)) value(name, attr.get('value'))
    },
    JSXSpreadAttribute: (attr) => props(attr.get('argument')),
    ObjectProperty(property) {
      if (propName(property.node.key, property.node.computed) === 'defaultProps') {
        props(property.get('value'))
      }
    },
    AssignmentPattern(pattern) {
      const parent = pattern.parent
      if (!t.isObjectProperty(parent)) return
      const name = propName(parent.key, parent.computed)
      if (textProps.has(name)) value(name, pattern.get('right'))
    },
    AssignmentExpression(assignment) {
      const left = assignment.node.left
      if (
        t.isMemberExpression(left) &&
        propName(left.property, left.computed) === 'defaultProps'
      ) {
        props(assignment.get('right'))
      }
    },
    ClassProperty(property) {
      if (
        property.node.static &&
        propName(property.node.key, property.node.computed) === 'defaultProps'
      ) {
        props(property.get('value'))
      }
    },
    CallExpression(call) {
      const callee = call.node.callee
      const name = t.isMemberExpression(callee)
        ? propName(callee.property, callee.computed)
        : propName(callee)
      if (name !== 'styled' && name !== 'createElement' && name !== 'cloneElement') return
      const args = call.get('arguments')
      props(args[1])
      if (name !== 'styled' && !args[0]?.isStringLiteral({ value: 'style' }))
        value('children', args.slice(2))
    },
  })
}

export default {
  name: 'ui-strings',
  description:
    'Reject hard-coded labels and children in library component source (T-36).',
  async run() {
    const violations: Violation[] = []
    let files = 0
    const sources = new Bun.Glob(
      '{code/core/*,code/ui/*,packages/content/*,packages/content/fonts/*,devtools/cli,devtools/cli/*,devtools/create-thestralui,devtools/editor/language-service,devtools/editor/vscode,devtools/eslint-plugin}/src/**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}'
    )
    for await (const path of sources.scan('.')) {
      if (
        /(?:^|\/)(?:node_modules|__tests__|tests?)\/|\.(?:test(?:-d)?|spec|d)\.[^.]+$/.test(
          path
        )
      )
        continue
      scan(path, await readFile(path, 'utf8'), violations)
      files++
    }
    if (!files) throw Error('No code/ui or code/core component sources found')
    return { violations, notes: [`Scanned ${files} source files.`] }
  },
} satisfies Gate
