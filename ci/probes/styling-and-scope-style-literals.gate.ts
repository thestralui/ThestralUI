import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseSync, Visitor, visitorKeys, type Node } from 'oxc-parser'
import postcss from 'postcss'
import { isKnownColorName } from '../../packages/core/src/color/normalize'
import { shorthands as legacy } from '../../packages/content/presets'
import { shorthands as current } from '../../packages/content/presets/src/shorthands/v6'
import { colorTokens } from '../../packages/content/themes/src/tokens'
import { radius, space } from '../../packages/content/themes/src/v5-tokens'
import {
  tailwindRadius,
  tailwindSpace,
} from '../../packages/content/presets/src/v6-tailwind-scales.generated'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'
import { styleFiles } from './styling-and-scope-style-files'

const shorthands: Record<string, string> = { ...legacy, ...current }
const scales = {
  radius: new Set([...Object.keys(radius), ...Object.keys(tailwindRadius)]),
  space: new Set([...Object.keys(space), ...Object.keys(tailwindSpace)]),
}

function category(key: string, flat = true) {
  const prop = ((flat && shorthands[key]) || key).replaceAll('-', '').toLowerCase()
  if (/^(?:border.*radius|radius)$/.test(prop)) return 'radius'
  if (
    /^(?:(?:scroll)?(?:padding|margin).*|(?:row|column)?gap|inset.*|top|right|bottom|left)$/.test(
      prop
    )
  )
    return 'space'
  if (
    /(?:color|shadow)$/.test(prop) ||
    /^(?:background(?:image)?|fill|stroke|outline|border(?:inline|block|top|bottom|left|right)?(?:start|end)?)$/.test(
      prop
    )
  )
    return 'color'
}

function rawValue(
  kind: NonNullable<ReturnType<typeof category>>,
  value: string | number,
  flat: boolean
) {
  if (typeof value === 'number') return value !== 0
  // Token names and URL payloads are opaque. Keep var() fallbacks for inspection.
  const literal = value.replace(/url\((?:"[^"]*"|'[^']*'|[^)])*\)|(?:--|\$)[\w.-]+/gi, '')
  if (kind === 'color') {
    if (
      /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|device-cmyk)\s*\(/i.test(
        literal
      )
    )
      return true
    return (literal.match(/[a-z][\w-]*/gi) ?? []).some(
      (name) =>
        name.toLowerCase() !== 'transparent' &&
        isKnownColorName(name.toLowerCase()) &&
        !(flat && Object.hasOwn(colorTokens, name))
    )
  }
  for (const match of literal.matchAll(
    /(?<![\w.-])([+-]?(?:\d*\.\d+|\d+))([a-z]+|%)?(?![\w.-])/gi
  )) {
    if (Number(match[1]) === 0) continue
    if (flat && !match[2] && scales[kind].has(match[1])) continue
    return true
  }
  return false
}

function keyName(node: Node) {
  if (node.type === 'Identifier' || node.type === 'JSXIdentifier') return node.name
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value
}

function inspectScript(path: string, source: string) {
  const parsed = parseSync(path, source)
  if (parsed.errors.length) throw Error(path + ': ' + parsed.errors[0].message)
  const findings: Violation[] = []
  const declarations = new Map<string, Node | null>()
  const work: { node: Node; key: string; flat: boolean }[] = []
  const styleCalls = new Set(['style', 'styled'])
  new Visitor({
    ImportSpecifier(node) {
      const name = keyName(node.imported)
      if (name && styleCalls.has(name)) styleCalls.add(node.local.name)
    },
    VariableDeclarator(node) {
      if (node.id.type === 'Identifier' && node.init)
        declarations.set(node.id.name, declarations.has(node.id.name) ? null : node.init)
    },
    CallExpression(node) {
      const callee = node.callee
      const name =
        callee.type === 'MemberExpression' ? keyName(callee.property) : keyName(callee)
      const native =
        callee.type === 'MemberExpression' &&
        keyName(callee.object) === 'StyleSheet' &&
        name === 'create'
      const resolver =
        callee.type === 'MemberExpression' &&
        ((name === 'dynamic' && styleCalls.has(keyName(callee.object) ?? '')) ||
          (name === 'resolve' && node.arguments[0]?.type === 'ArrowFunctionExpression'))
      if (native || resolver || (name && styleCalls.has(name))) {
        for (const arg of node.arguments) work.push({ node: arg, key: '', flat: !native })
      }
    },
    JSXOpeningElement(node) {
      const name = keyName(node.name)
      const flat =
        (!name || /^[A-Z]/.test(name)) &&
        !/^(?:circle|ellipse|svg|path|rect|line|polygon|polyline|g|stop)$/i.test(
          name ?? ''
        )
      for (const attr of node.attributes) {
        if (attr.type === 'JSXSpreadAttribute') {
          work.push({ node: attr.argument, key: '', flat })
        } else if (attr.name.type === 'JSXIdentifier' && attr.value) {
          const key = attr.name.name
          if (category(key, flat) || /style$/i.test(key))
            work.push({ node: attr.value, key, flat: key !== 'style' && flat })
        }
      }
    },
  }).visit(parsed.program)

  const seen = new Map<Node, Set<string>>()
  const reported = new Set<string>()
  function inspect(node: Node, key: string, flat: boolean) {
    const context = (flat ? 'flat/' : 'css/') + key
    const contexts = seen.get(node) ?? new Set<string>()
    if (contexts.has(context)) return
    contexts.add(context)
    seen.set(node, contexts)
    if (node.type === 'Identifier') {
      const declaration = declarations.get(node.name)
      if (declaration) inspect(declaration, key, flat)
      return
    }
    if (node.type === 'Property') {
      inspect(node.value, keyName(node.key) ?? '', flat && keyName(node.key) !== 'style')
      return
    }
    const kind = category(key, flat)
    const value =
      node.type === 'Literal'
        ? node.value
        : node.type === 'TemplateLiteral'
          ? node.quasis.map((q) => q.value.cooked ?? q.value.raw).join(' ')
          : node.type === 'UnaryExpression' &&
              node.operator === '-' &&
              node.argument.type === 'Literal' &&
              typeof node.argument.value === 'number'
            ? -node.argument.value
            : undefined
    if (typeof value === 'string' || typeof value === 'number') {
      const id = node.start + '/' + key
      if (kind && rawValue(kind, value, flat) && !reported.has(id)) {
        reported.add(id)
        findings.push({
          path,
          line: source.slice(0, node.start).split('\n').length,
          rule: 'raw-' + kind,
          snippet: key + ': ' + source.slice(node.start, node.end),
        })
      }
      return
    }
    if (node.type === 'ConditionalExpression') {
      inspect(node.consequent, key, flat)
      inspect(node.alternate, key, flat)
      return
    }
    if (node.type === 'LogicalExpression') {
      if (node.operator !== '&&') inspect(node.left, key, flat)
      inspect(node.right, key, flat)
      return
    }
    // Data used to compute a style (theme access, helper arguments, etc.) is not itself a declaration.
    if (node.type === 'MemberExpression') {
      if (!kind) inspect(node.object, key, flat)
      return
    }
    if (
      node.type === 'CallExpression' ||
      (node.type.startsWith('JSX') && node.type !== 'JSXExpressionContainer')
    )
      return
    for (const childKey of visitorKeys[node.type] ?? []) {
      if (childKey === 'typeAnnotation' || childKey === 'params') continue
      const child: unknown = Reflect.get(node, childKey)
      for (const item of Array.isArray(child) ? child : [child]) {
        if (item && typeof item === 'object' && 'type' in item)
          inspect(item as Node, key, flat)
      }
    }
  }
  for (const item of work) inspect(item.node, item.key, item.flat)
  return findings.sort((a, b) => a.line! - b.line!)
}

export function scanStyles(root: string) {
  const files = styleFiles(root)
  const violations: Violation[] = []
  for (const path of files) {
    const source = readFileSync(join(root, path), 'utf8')
    if (!path.endsWith('.css')) violations.push(...inspectScript(path, source))
    else
      postcss.parse(source, { from: path }).walkDecls((decl) => {
        const kind = category(decl.prop, false)
        if (kind && rawValue(kind, decl.value, false))
          violations.push({
            path,
            line: decl.source?.start?.line,
            rule: 'raw-' + kind,
            snippet: decl.prop + ': ' + decl.value,
          })
      })
  }
  return {
    violations,
    notes: [
      `Scanned ${files.length} shipped source files for raw color, spacing and radius values.`,
    ],
  }
}

export default {
  name: 'styling-and-scope-style-literals',
  description: 'Require theme or scale values for component colors, spacing and radii.',
  async run() {
    return scanStyles(process.cwd())
  },
} satisfies Gate
