import { readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { globSync } from 'glob'
import { parseSync, Visitor, type Node } from 'oxc-parser'
import {
  glassTintOpacity,
  maxGlassTintOpacity,
} from '../../packages/ui/src/components/surfaces/glass/tint-opacity'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'

type Module = { path: string; source: string }
type Props = { tint?: Node; opaqueTint?: Node }
type Bindings = Map<string, Node>
type Palette = Map<string, Set<string>>

function name(node: Node) {
  if (node.type === 'Identifier' || node.type === 'JSXIdentifier') return node.name
  if (node.type === 'Literal') return String(node.value)
}

function literal(node: Node) {
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value
  if (node.type === 'TemplateLiteral' && !node.expressions.length)
    return node.quasis[0].value.cooked ?? undefined
}

// Keep possible object branches separate, so a reason on one preset cannot excuse another.
function choices(node: Node, bindings: Bindings, seen = new Set<Node>()): Node[] {
  if (seen.has(node)) return []
  const next = new Set(seen).add(node)
  const resolve = (value: Node) => choices(value, bindings, next)
  switch (node.type) {
    case 'Identifier': {
      const bound = bindings.get(node.name)
      if (bound) return resolve(bound)
      break
    }
    case 'JSXExpressionContainer':
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
    case 'TSTypeAssertion':
    case 'TSNonNullExpression':
      return resolve(node.expression)
    case 'ConditionalExpression':
      return [...resolve(node.consequent), ...resolve(node.alternate)]
    case 'LogicalExpression':
      return [...resolve(node.left), ...resolve(node.right)]
    case 'CallExpression': {
      const isDynamicColor = resolve(node.callee).some(
        (callee) =>
          name(callee) === 'DynamicColorIOS' ||
          (callee.type === 'MemberExpression' &&
            name(callee.property) === 'DynamicColorIOS')
      )
      if (!isDynamicColor || !node.arguments[0]) break
      const colors: Node[] = []
      for (const branches of resolve(node.arguments[0])) {
        if (branches.type !== 'ObjectExpression') continue
        for (const prop of branches.properties) {
          if (
            prop.type === 'Property' &&
            ['light', 'dark', 'highContrastLight', 'highContrastDark'].includes(
              name(prop.key) ?? ''
            )
          )
            colors.push(...resolve(prop.value))
        }
      }
      if (colors.length) return colors
      break
    }
    case 'MemberExpression': {
      const keys = node.computed
        ? resolve(node.property).map(literal).filter(Boolean)
        : [name(node.property)]
      const found: Node[] = []
      for (const object of resolve(node.object)) {
        if (object.type !== 'ObjectExpression') continue
        for (const prop of object.properties) {
          if (prop.type === 'Property' && (!keys.length || keys.includes(name(prop.key))))
            found.push(...resolve(prop.value))
        }
      }
      if (found.length) return found
    }
  }
  return [node]
}

function propsFromObject(node: Node, bindings: Bindings, seen: Set<Node>): Props[] {
  if (seen.has(node)) return [{}]
  const next = new Set(seen).add(node)
  return choices(node, bindings).flatMap((object) => {
    let variants: Props[] = [{}]
    if (object.type !== 'ObjectExpression') return variants
    for (const prop of object.properties) {
      if (prop.type === 'SpreadElement') {
        const extra = propsFromObject(prop.argument, bindings, next)
        variants = variants.flatMap((current) =>
          extra.map((value) => ({ ...current, ...value }))
        )
      } else {
        const key = name(prop.key)
        if (key === 'tint' || key === 'opaqueTint')
          for (const current of variants) current[key] = prop.value
      }
    }
    return variants
  })
}

function paletteAlphas(
  value: string,
  palette: Palette,
  seen = new Set<string>()
): number[] {
  if (seen.has(value)) return []
  const colors = palette.get(value.replace(/^\$/, ''))
  if (colors) {
    const next = new Set(seen).add(value)
    return [...colors].flatMap((color) => paletteAlphas(color, palette, next))
  }
  const alpha = glassTintOpacity(value)
  return alpha === undefined ? [] : [alpha]
}

export function glassTintViolations(modules: Module[]) {
  const violations: Violation[] = []
  const palette: Palette = new Map()
  const check: Array<() => void> = []
  for (const { path, source } of modules) {
    const paletteFile = /(?:theme|palette|config|color|token)/i.test(basename(path))
    if (!paletteFile && !/\bGlass\b|\bthemes\s*:/.test(source)) continue
    const parsed = parseSync(path, source)
    if (parsed.errors.length) throw Error(path + ': ' + parsed.errors[0].message)
    const bindings: Bindings = new Map()
    const surfaces = new Set(['Glass'])
    new Visitor({
      VariableDeclarator(node) {
        if (node.id.type === 'Identifier' && node.init)
          bindings.set(node.id.name, node.init)
      },
      ImportSpecifier(node) {
        if (name(node.imported) === 'Glass') surfaces.add(node.local.name)
        if (
          name(node.imported) === 'DynamicColorIOS' &&
          node.local.name !== 'DynamicColorIOS'
        )
          bindings.set(node.local.name, node.imported)
      },
    }).visit(parsed.program)
    const visitedPalettes = new Set<Node>()
    function collectPalette(object: Node) {
      if (object.type !== 'ObjectExpression' || visitedPalettes.has(object)) return
      visitedPalettes.add(object)
      for (const prop of object.properties) {
        if (prop.type === 'SpreadElement') {
          choices(prop.argument, bindings).forEach(collectPalette)
          continue
        }
        const key = name(prop.key)
        if (!key) continue
        for (const entry of choices(prop.value, bindings)) {
          if (entry.type === 'ObjectExpression') collectPalette(entry)
          const value = literal(entry)
          if (value === undefined || key === value) continue
          const values = palette.get(key) ?? new Set<string>()
          values.add(value)
          palette.set(key, values)
        }
      }
    }
    new Visitor({
      VariableDeclarator(node) {
        if (
          node.init &&
          node.id.type === 'Identifier' &&
          /(?:dark|light|theme|palette|colors|tokens)/i.test(node.id.name)
        )
          choices(node.init, bindings).forEach(collectPalette)
      },
      Property(node) {
        if (name(node.key) === 'themes' || name(node.key) === 'tokens')
          choices(node.value, bindings).forEach(collectPalette)
      },
      JSXOpeningElement(node) {
        const tag = node.name
        const local = tag.type === 'JSXIdentifier' && bindings.get(tag.name)
        const refersToGlass =
          (tag.type === 'JSXIdentifier' && surfaces.has(tag.name)) ||
          (tag.type === 'JSXMemberExpression' && tag.property.name === 'Glass') ||
          (local &&
            choices(local, bindings).some(
              (target) =>
                (target.type === 'Identifier' && surfaces.has(target.name)) ||
                (target.type === 'MemberExpression' && name(target.property) === 'Glass')
            ))
        if (!refersToGlass) return
        let variants: Props[] = [{}]
        for (const attr of node.attributes) {
          if (attr.type === 'JSXSpreadAttribute') {
            const extra = propsFromObject(attr.argument, bindings, new Set())
            variants = variants.flatMap((current) =>
              extra.map((value) => ({ ...current, ...value }))
            )
          } else {
            const key = name(attr.name)
            if (key === 'tint' || key === 'opaqueTint') {
              for (const current of variants) current[key] = attr.value ?? attr
            }
          }
        }
        check.push(() => {
          for (const { tint, opaqueTint } of variants) {
            if (!tint) continue
            const reasons = opaqueTint ? choices(opaqueTint, bindings) : []
            if (reasons.length && reasons.every((reason) => !!literal(reason)?.trim()))
              continue
            for (const entry of choices(tint, bindings)) {
              // A caller can pass a resolved theme colour directly as theme.foo.val.
              const value =
                literal(entry) ??
                (entry.type === 'MemberExpression' &&
                name(entry.property) === 'val' &&
                entry.object.type === 'MemberExpression'
                  ? name(entry.object.property)
                  : undefined)
              if (!value) continue
              const alpha = Math.max(...paletteAlphas(value, palette))
              if (alpha <= maxGlassTintOpacity) continue
              violations.push({
                path,
                line: source.slice(0, tint.start).split('\n').length,
                rule: 'glass-tint-opacity',
                snippet: source.slice(tint.start, tint.end),
                message: `Glass tint "${value}" reaches ${+(alpha * 100).toFixed(2)}% opacity, above ${maxGlassTintOpacity * 100}%. Supply a translucent tint or an opaqueTint reason.`,
              })
            }
          }
        })
      },
    }).visit(parsed.program)
  }
  for (const inspect of check) inspect()
  return violations
}

export default {
  name: 'glass-tint',
  description: 'Keep the backdrop visible through authored Glass tints.',
  async run() {
    const ignore = [
      '**/{node_modules,dist,build,types,__tests__}/**',
      '*/**/tests/**',
      '**/*.{d,test,spec}.{js,jsx,ts,tsx}',
    ]
    function scan(patterns: string[], cwd = '.') {
      const files = globSync(patterns, { cwd, ignore, nodir: true }).sort()
      if (!files.length) throw Error('Missing UI source modules in ' + cwd)
      return glassTintViolations(
        files.map((file) => {
          const path = join(cwd, file)
          return { path, source: readFileSync(path, 'utf8') }
        })
      )
    }
    const findings = scan([
      'packages/**/src/**/*.{js,jsx,ts,tsx}',
      'devtools/**/src/**/*.{js,jsx,ts,tsx}',
      'apps/{starters,harness,expo-go}/**/*.{jsx,tsx}',
      'tests/{consumers/native,consumers/web,hydration,perf/android-timing}/**/*.{jsx,tsx}',
      'apps/docs-site/examples/**/*.{ts,tsx}',
    ])
    const consumer = process.env.THESTRALUI_UI_WORKSPACE
    if (consumer)
      findings.push(
        ...scan(
          [
            'apps/*/*.{js,jsx,ts,tsx}',
            'apps/*/{app,src}/**/*.{js,jsx,ts,tsx}',
            'packages/*/src/**/*.{js,jsx,ts,tsx}',
          ],
          consumer
        )
      )
    if (findings.length)
      throw Error(findings.map((v) => v.path + ':' + v.line + ' ' + v.message).join('\n'))
    return {
      violations: [],
      notes: [`Maximum authored Glass tint opacity: ${maxGlassTintOpacity * 100}%.`],
    }
  },
} satisfies Gate
