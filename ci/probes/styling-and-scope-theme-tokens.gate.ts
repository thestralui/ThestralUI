import { parseSync, Visitor, type Node } from 'oxc-parser'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'
import { resolveToken, shippedPacks, themeValues } from './styling-and-scope-themes'

async function duplicateNames() {
  const violations: Violation[] = []
  for (const dir of [
    'packages/content/themes/src',
    'packages/content/presets/src',
    'code/core/themes/src',
    'code/core/config/src',
  ]) {
    for await (const name of new Bun.Glob('**/*.{ts,tsx}').scan(dir)) {
      const path = dir + '/' + name
      const source = await Bun.file(path).text()
      const parsed = parseSync(path, source)
      if (parsed.errors.length) throw Error(path + ': ' + parsed.errors[0].message)
      const check = (nodes: (Node | null | undefined)[]) => {
        const names = new Set<string>()
        for (const node of nodes) {
          const name =
            node?.type === 'Identifier'
              ? node.name
              : node?.type === 'Literal'
                ? String(node.value)
                : null
          if (name === null || !node) continue
          if (names.has(name))
            violations.push({
              path,
              line: source.slice(0, node.start).split('\n').length,
              rule: 'duplicate-name',
              snippet: 'duplicate key ' + name,
            })
          names.add(name)
        }
      }
      new Visitor({
        ObjectExpression(node) {
          check(
            node.properties.flatMap((property) =>
              property.type === 'Property' &&
              (!property.computed || property.key.type === 'Literal')
                ? [property.key]
                : []
            )
          )
        },
        VariableDeclarator(node) {
          if (
            node.id.type === 'Identifier' &&
            node.id.name === 'ks' &&
            node.init?.type === 'ArrayExpression'
          )
            check(node.init.elements)
        },
        CallExpression(node) {
          if (
            node.callee.type === 'Identifier' &&
            node.callee.name === 't' &&
            node.arguments[0]?.type === 'ArrayExpression'
          )
            check(
              node.arguments[0].elements.flatMap((pair) =>
                pair?.type === 'ArrayExpression' ? [pair.elements[0]] : []
              )
            )
        },
      }).visit(parsed.program)
    }
  }
  return violations
}

export default {
  name: 'styling-and-scope-theme-tokens',
  description:
    'Validate light/dark twins, generated keys and token references in shipped theme packs and defaults.',
  async run() {
    const violations = await duplicateNames()
    const packs = await shippedPacks()
    for (const pack of packs) {
      const report = (rule: string, snippet: string) =>
        violations.push({ path: pack.path, rule, snippet })
      const validate = (
        domain: string,
        key: string,
        label: string,
        theme?: Record<string, number | string>
      ) => {
        try {
          const value = resolveToken(pack.tokens, domain, key, theme)
          if (
            domain === 'color' &&
            (typeof value !== 'string' || !Bun.color(value, '[rgba]'))
          )
            throw Error('invalid color ' + value)
        } catch (error) {
          report('token-value', label + ': ' + (error as Error).message)
        }
      }
      for (const [domain, tokens] of Object.entries(pack.tokens))
        for (const key of Object.keys(tokens)) validate(domain, key, domain + '.' + key)
      for (const base of ['light', 'dark'])
        if (!Object.hasOwn(pack.themes, base))
          report('theme-twin', 'missing base ' + base)
      for (const [name, raw] of Object.entries(pack.themes)) {
        const twinName = name.replace(/^(light|dark)(?=_|$)/, (prefix) =>
          prefix === 'light' ? 'dark' : 'light'
        )
        const twin = pack.themes[twinName]
        if (!twin || twinName === name)
          report('theme-twin', name + ' has no opposite scheme')
        else
          for (const key of Object.keys(raw))
            if (!Object.hasOwn(twin, key))
              report('twin-key', name + '.' + key + ' absent from ' + twinName)
        const values = themeValues(pack, name)
        for (const key of Object.keys(raw))
          validate('color', key, name + '.' + key, values)
      }
    }
    return {
      violations,
      notes: ['Checked generated names, token domains and every shipped theme twin.'],
    }
  },
} satisfies Gate
