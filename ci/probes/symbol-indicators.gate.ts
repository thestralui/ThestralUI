import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'glob'
import { parseSync, Visitor, type Node } from 'oxc-parser'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'

const indicator =
  /[﹀︿⌄⌃›‹❯❮❱❰▾▿▴▵▸▹◂◃▼▲▶◀✕✖✗✔✓☰➜✦✧★☆⋮⋯←→↑↓⏷⏵🎞🎥]|^[\s\uFE0F]*(?:…|\.\.\.|×|−)[\s\uFE0F]*$/u

export function symbolViolations(path: string, source: string) {
  const violations: Violation[] = []
  function inspect(value: string, offset: number) {
    if (indicator.test(value)) {
      violations.push({
        path,
        line: source.slice(0, offset).split('\n').length,
        rule: 'symbol-indicator',
        snippet: value.trim(),
        message: 'Render the indicator with a symbol: ' + JSON.stringify(value.trim()),
      })
    }
  }
  function decode(value: string) {
    return value.replace(
      /\\u(?:\{([0-9a-f]+)\}|([0-9a-f]{4}))|&#(?:x([0-9a-f]+)|(\d+));|&(rsaquo|lsaquo|times|hellip|rarr|larr);/gi,
      (_, brace, fixed, hex, decimal, entity) => {
        if (entity) {
          const codes: Record<string, number> = {
            rsaquo: 8250,
            lsaquo: 8249,
            times: 215,
            hellip: 8230,
            rarr: 8594,
            larr: 8592,
          }
          return String.fromCodePoint(codes[entity.toLowerCase()])
        }
        const code = decimal ? Number(decimal) : parseInt(brace ?? fixed ?? hex, 16)
        return code <= 0x10ffff ? String.fromCodePoint(code) : _
      }
    )
  }

  if (/\.(?:swift|m|mm|kt|java|strings)$/.test(path)) {
    // Consume comments and complete string literals in order so a comment marker inside a title stays text.
    const tokens =
      /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"""([\s\S]*?)"""|"((?:\\[\s\S]|[^"\\])*)"/g
    for (const match of source.matchAll(tokens)) {
      const literal = match[1] ?? match[2]
      if (literal !== undefined) inspect(decode(literal), match.index)
    }
  } else if (path.endsWith('.css')) {
    // Only generated text paints a CSS string. URLs and selectors have other semantics.
    for (const match of source.matchAll(/\/\*[\s\S]*?\*\/|\bcontent\s*:\s*([^;}]+)/gi)) {
      if (!match[1]) continue
      for (const part of match[1].matchAll(/"([^"]*)"|'([^']*)'/g)) {
        const value = (part[1] ?? part[2]).replace(
          /\\([a-f\d]{1,6})\s?/gi,
          (raw, digits) => {
            const point = parseInt(digits, 16)
            return point <= 0x10ffff ? String.fromCodePoint(point) : raw
          }
        )
        inspect(value, match.index)
      }
    }
  } else if (path.endsWith('.xml')) {
    const tokens = /<!--[\s\S]*?-->|"([^"]*)"|'([^']*)'|>([^<]+)</g
    for (const match of source.matchAll(tokens)) {
      const value = match[1] ?? match[2] ?? match[3]
      if (value !== undefined) inspect(decode(value), match.index)
    }
  } else {
    const parsed = parseSync(path, source)
    if (parsed.errors.length) throw Error(path + ': ' + parsed.errors[0].message)
    const diagnosticRanges: Array<[number, number]> = []
    const diagnosticArguments = new Set<Node>()
    const propertyNames = new Set<Node>()
    const uses = new Map<string, number>()
    const sinkUses = new Map<string, number>()
    const bindings = new Map<string, Node>()
    new Visitor({
      MemberExpression(node) {
        if (!node.computed) propertyNames.add(node.property)
      },
      CallExpression(node) {
        const target = node.callee
        if (
          target.type !== 'MemberExpression' ||
          target.object.type !== 'Identifier' ||
          target.object.name !== 'console'
        )
          return
        for (const arg of node.arguments) {
          diagnosticRanges.push([arg.start, arg.end])
          diagnosticArguments.add(arg)
        }
      },
      VariableDeclarator(node) {
        if (node.id.type === 'Identifier' && node.init)
          bindings.set(node.id.name, node.init)
      },
      Identifier(node) {
        if (propertyNames.has(node)) return
        uses.set(node.name, 1 + (uses.get(node.name) ?? 0))
        if (diagnosticArguments.has(node))
          sinkUses.set(node.name, 1 + (sinkUses.get(node.name) ?? 0))
      },
    }).visit(parsed.program)
    for (const [name, count] of sinkUses) {
      const value = bindings.get(name)
      if (value && uses.get(name) === count + 1)
        diagnosticRanges.push([value.start, value.end])
    }
    function uiString(value: string, node: Node) {
      if (
        !diagnosticRanges.some(([start, end]) => start <= node.start && node.end <= end)
      )
        inspect(decode(value), node.start)
    }
    const joined = new Set<Node>()
    function concatenate(node: Node): string {
      joined.add(node)
      if (node.type === 'BinaryExpression' && node.operator === '+') {
        return concatenate(node.left) + concatenate(node.right)
      }
      return node.type === 'Literal' && typeof node.value === 'string'
        ? node.value
        : '{value}'
    }
    new Visitor({
      BinaryExpression(node) {
        if (node.operator === '+' && !joined.has(node)) uiString(concatenate(node), node)
      },
      JSXText(node) {
        uiString(node.value, node)
      },
      Literal(node) {
        if (!joined.has(node) && typeof node.value === 'string')
          uiString(node.value, node)
      },
      TemplateLiteral(node) {
        uiString(
          node.quasis.map((part) => part.value.cooked ?? part.value.raw).join('{value}'),
          node
        )
      },
    }).visit(parsed.program)
  }
  return violations
}

export default {
  name: 'symbol-indicators',
  description: 'Use symbols for visual indicators in UI strings and attributed titles.',
  async run() {
    const files = globSync(
      [
        'packages/ui/src/**/*.{ts,tsx,js,jsx,css}',
        'packages/{thestralui/src/setup/styling/views,ui/src/styling,platforms/web/src/rendering}/**/*.{ts,tsx,js,jsx}',
        'packages/thestralui/src/**/*.{ts,tsx,js,jsx}',
        'packages/{platforms/*,core,contracts}/src/**/*.{ts,tsx,js,jsx,css}',
        'packages/integrations/*/*/src/**/*.{ts,js,css}',
        'tests/packages/{field,input,progress,react-native-web-lite}/src/**/*.{ts,tsx,js,jsx,css}',
        'tests/support/sandbox-ui/src/**/*.{tsx,jsx}',
        '{packages/ui,packages/thestralui,packages/platforms/web,packages/content/icons,tests/support/sandbox-ui}/src/**/*.{ts,js,css}',
        'apps/starters/**/*.{tsx,jsx}',
        'tests/consumers/{native,web}/**/*.{tsx,jsx}',
        'apps/{harness,expo-go}/src/**/*.{tsx,jsx,ts,js}',
        'packages/integrations/*/*/{ios,android/src/main}/**/*.{swift,m,mm,kt,java,xml,strings}',
      ],
      {
        nodir: true,
        ignore: [
          '**/{node_modules,dist,build,types}/**',
          '*/**/{tests,__tests__}/**',
          '**/*.{test,spec,d}.{ts,tsx,js,jsx}',
        ],
      }
    )
    const consumer = process.env.THESTRALUI_UI_WORKSPACE
    if (consumer) {
      const consumerFiles = globSync(
        [
          'apps/*/*.{js,jsx,ts,tsx}',
          'apps/*/{app,src}/**/*.{js,jsx,ts,tsx}',
          'packages/*/src/**/*.{js,jsx,ts,tsx}',
        ],
        {
          cwd: consumer,
          nodir: true,
          ignore: [
            '**/node_modules/**',
            '**/{tests,__tests__}/**',
            '**/*.{test,spec,d}.{ts,tsx,js,jsx}',
          ],
        }
      )
      if (!consumerFiles.length)
        throw Error('Missing application UI sources in ' + consumer)
      files.push(...consumerFiles.map((file) => join(consumer, file)))
    }
    if (!files.length) throw Error('Missing UI sources')
    const violations = files
      .sort()
      .flatMap((file) => symbolViolations(file, readFileSync(file, 'utf8')))
    // This is a zero-tolerance gate. Baselines cannot suppress a rendered indicator.
    if (violations.length)
      throw Error(
        violations.map((v) => v.path + ':' + v.line + ' ' + v.message).join('\n')
      )
    return { violations: [], notes: [`Scanned ${files.length} UI sources.`] }
  },
} satisfies Gate
