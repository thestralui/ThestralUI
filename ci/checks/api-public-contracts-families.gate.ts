import { existsSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, relative, resolve } from 'node:path'
import ts from 'typescript-api'
import type { Violation } from '../../scripts/lib/exceptions'
import type { Gate } from './run'
import { bindingType, withPackedDeclarations } from './api-public-contracts-declarations'
import {
  apiReports,
  familyDir,
  inventoryFile,
  readBindings,
  type Binding,
  type Family,
  type Props,
} from './api-public-contracts-family-api'
import {
  evidenceFiles,
  evidenceIndex,
  mdxTables,
  storyPattern,
  testPattern,
  scenarioTitles,
  coversFamily,
} from './api-public-contracts-family-evidence'

const headings = ['Purpose', 'Slots', 'States', 'Tokens', 'API', 'Evidence']
const latestDocs = 'docs/reference/components/'
const has = (path: string) => (existsSync(path) ? readFileSync(path, 'utf8') : '')
const linkPaths = (text: string, path: string) =>
  [...text.matchAll(/\[[^\]]+\]\(([^)#]+)(?:#[^)]*)?\)/g)].map((m) =>
    relative('.', resolve(dirname(path), m[1]))
  )
const normalizeType = (type: string) =>
  type.replace(/\s*\|\s*undefined\b/g, '').replace(/\s/g, '')

function checkWebsite(
  f: Family,
  bindings: Map<string, Binding>,
  report: (path: string, rule: string, site: string) => void
) {
  if (
    !f.doc ||
    !f.doc.startsWith(latestDocs) ||
    !f.doc.endsWith('.mdx') ||
    !existsSync(f.doc)
  ) {
    report(inventoryFile, 'S-38-site-doc', f.id)
    return
  }
  const page = has(f.doc)
  const main = /^component:\s*([^\n]+)/m.exec(page)?.[1]?.trim() ?? ''
  const candidates = f.exports
    .map((key) => bindings.get(key))
    .filter((b): b is Binding => !!b?.component)
  const fields = [
    ...(page.split('---')[1]?.matchAll(/^(name|package):\s*(.+)$/gm) ?? []),
  ].map((m) => m[2].trim())
  if (!fields.includes(f.id) && !candidates.some((b) => b.key.endsWith(':' + main))) {
    report(inventoryFile, 'S-38-site-doc', f.id)
    return
  }
  for (const { heading, rows, dynamic } of mdxTables(f.doc)) {
    const name = heading.replace(/[`<>]/g, '').split(/[ (]/)[0]
    let props: Props | undefined
    for (const key of [name, ...(name.includes('.') ? [] : [main])]) {
      const [root, part] = key.split('.')
      const binding = candidates.find((b) => b.key.endsWith(':' + root))
      props = part ? binding?.parts.get(part) : binding?.props
      if (props) break
    }
    if (!props || dynamic) report(f.doc, 'S-39-site-table', heading)
    if (!props) continue
    const expected = new Map([...props].map(([k, v]) => [k.replace(/^\?/, ''), v]))
    const listed = new Set<string>()
    for (const row of rows) {
      if (listed.has(row.name))
        report(f.doc, 'S-39-site-duplicate', heading + '.' + row.name)
      listed.add(row.name)
      const expectedType = expected.get(row.name)
      if (!expectedType) report(f.doc, 'S-39-site-extra', heading + '.' + row.name)
      else if (normalizeType(row.type) !== normalizeType(expectedType))
        report(
          f.doc,
          'S-39-site-type',
          heading + '.' + row.name + ' = ' + row.type + ' / ' + expectedType
        )
    }
    const missing = [...expected.keys()].filter((k) => !listed.has(k)).sort()
    if (missing.length)
      report(f.doc, 'S-39-site-missing', heading + ' ' + missing.join(', '))
  }
}

async function inspect(writeApi = false) {
  return withPackedDeclarations(async ({ checker, modules }) => {
    const violations: Violation[] = []
    const report = (path: string, rule: string, snippet: string) => {
      violations.push({ path, rule, snippet })
    }
    const families: Family[] = JSON.parse(has(inventoryFile))
    if (!Array.isArray(families) || !families.length)
      throw Error('Expected family inventory in ' + inventoryFile)
    const bindings = readBindings(checker, modules)
    const paths = evidenceFiles()
    const titles = new Map<string, Set<string>>()
    const evidence = evidenceIndex(
      families.flatMap((f) => [...f.stories, ...f.tests]),
      [...paths.cases, ...paths.stories]
    )
    const aliases = new Map<ts.Symbol, Set<string>>()
    for (const m of modules)
      for (const symbol of m.exports) {
        const s =
          symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
        const keys = aliases.get(s) ?? new Set<string>()
        keys.add(m.pkg.name + m.subpath.slice(1) + ':' + symbol.name)
        aliases.set(s, keys)
      }
    const tokenNames = new Set<string>()
    const config = modules
      .find((m) => m.pkg.name === '@thestralui/config-default' && m.subpath === '.')
      ?.exports.find((s) => s.name === 'getDefaultThestralUIConfig')
    if (config) {
      const { type, declaration } = bindingType(checker, config)
      const tokens = type.getCallSignatures()[0]?.getReturnType().getProperty('tokens')
      if (tokens)
        for (const category of checker
          .getTypeOfSymbolAtLocation(tokens, declaration)
          .getProperties()) {
          for (const key of checker
            .getTypeOfSymbolAtLocation(category, declaration)
            .getProperties())
            tokenNames.add(category.name + '.' + key.name)
        }
    }
    const seen = new Set<string>(),
      docs = new Set<string>()
    const ids = new Set<string>()
    for (const f of families) {
      if (!/^[a-z0-9-]+$/.test(f.id) || ids.has(f.id))
        throw Error('Invalid or duplicate family ' + f.id)
      ids.add(f.id)
      if (f.owner !== 'thestral-ui' || !f.exports.length)
        report(inventoryFile, 'T-06-family-metadata', f.id)
      const components: Binding[] = []
      for (const key of f.exports) {
        if (seen.has(key) || !bindings.has(key))
          report(inventoryFile, 'S-38-extra-or-duplicate-binding', key)
        seen.add(key)
        const binding = bindings.get(key)
        if (binding?.component) components.push(binding)
      }
      if (!components.length) continue
      const related = (path: string, b: Binding) => {
        if (
          ![...(aliases.get(b.symbol) ?? [])].some((key) => evidence.get(path)?.has(key))
        )
          return false
        if (!titles.has(path)) titles.set(path, scenarioTitles(path))
        return coversFamily(path, f.id, b.key, titles.get(path)!)
      }
      for (const [kind, files, pattern] of [
        ['story', f.stories, storyPattern],
        ['test', f.tests, testPattern],
      ] as const) {
        for (const path of files)
          if (!pattern.test(path) || !components.some((b) => related(path, b)))
            report(inventoryFile, 'T-06-unrelated-' + kind, f.id + ' ' + path)
        for (const b of components)
          if (!files.some((p) => pattern.test(p) && related(p, b)))
            report(inventoryFile, 'T-06-missing-' + kind, b.key)
      }
      checkWebsite(f, bindings, report)
      const path = familyDir + '/' + f.id + '.md'
      docs.add(path)
      const text = has(path)
      if (!text) {
        report(path, 'T-53-spec-missing', f.id)
        continue
      }
      const fm = /^---\n([\s\S]*?)\n---\n/.exec(text)
      if (!fm) {
        report(path, 'T-53-frontmatter', f.id)
        continue
      }
      const spec = JSON.parse(fm[1])
      const platforms = [...new Set(components.flatMap((b) => b.platforms))].sort()
      if (
        spec.family !== f.id ||
        spec.owner !== f.owner ||
        !['draft', 'stable'].includes(spec.status) ||
        !/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(spec.since) ||
        JSON.stringify(spec.platforms) !== JSON.stringify(platforms) ||
        !['client-only', 'server-safe'].includes(spec.rendering) ||
        (spec.rendering === 'server-safe' &&
          components.some((b) => {
            const pkg = modules.find((m) => m.pkg.name === b.key.split(':')[0])!.pkg
            return !JSON.parse(has(pkg.packed + '/package.json')).exports['.'][
              'react-server'
            ]
          }))
      )
        report(path, 'T-53-frontmatter', f.id)
      const found = [...text.matchAll(/^## (.+)$/gm)].map((m) => m[1])
      if (JSON.stringify(found) !== JSON.stringify(headings))
        report(path, 'T-53-section-order', f.id)
      const section = (name: string) =>
        text.split('## ' + name + '\n')[1]?.split('\n## ')[0] ?? ''
      const slots = section('Slots')
        .split('\n')
        .filter((s) => s.startsWith('|') && !/^\|\s*(?:Slot\s*\||[-:])/.test(s))
      if (
        !slots.length ||
        slots.some(
          (row) =>
            !/^\|[^|]+\|\s*(?:Optional|Required|None)\s*\|\s*[^|\s][^|]*\|$/.test(row)
        )
      )
        report(path, 'T-53-slot-omission', f.id)
      const states = section('States')
        .split('\n')
        .filter((s) => s.startsWith('|') && !/^\|\s*(?:State\s*\||[-:])/.test(s))
      for (const row of states) {
        const refs = linkPaths(row, path)
        if (refs[0] && !titles.has(refs[0])) titles.set(refs[0], scenarioTitles(refs[0]))
        const title = /^\|\s*(.*?)\s*\|\s*\[/.exec(row)?.[1]?.replaceAll('\\|', '|') ?? ''
        if (
          refs.length !== 1 ||
          !f.tests.includes(refs[0]) ||
          !titles.get(refs[0])?.has(title) ||
          !components.some((b) => related(refs[0], b))
        )
          report(path, 'T-53-state-scenario', row)
      }
      if (!states.length) report(path, 'T-53-state-scenario', f.id)
      const tokenText = section('Tokens')
      for (const token of tokenText.matchAll(/`([^`]+)`/g))
        if (!tokenNames.has(token[1])) report(path, 'T-53-unknown-token', token[1])
      if (/(?:#[\da-f]{3,8}\b|\b\d+(?:px|rem|em)\b|rgba?\()/i.test(tokenText))
        report(path, 'T-53-token-literal', tokenText.trim())
      const links = linkPaths(section('Evidence'), path)
      for (const source of [...f.stories, ...f.tests])
        if (!links.includes(source)) report(path, 'T-53-evidence-link', source)
      if (
        spec.status === 'stable' &&
        platforms.includes('native') &&
        !f.tests.some(
          (t) =>
            t.startsWith('code/test-app/e2e/') && components.some((b) => related(t, b))
        )
      )
        report(path, 'T-53-native-scenario', f.id)
      if (
        !linkPaths(section('API'), path).includes(
          familyDir + '/api/' + f.id + '.generated.md'
        )
      )
        report(path, 'S-39-api-link', f.id)
    }
    for (const key of bindings.keys())
      if (!seen.has(key)) report(inventoryFile, 'S-38-unmapped-binding', key)
    for (const path of new Bun.Glob(familyDir + '/*.md').scanSync('.'))
      if (!docs.has(path)) report(path, 'T-53-extra-spec', path)
    const api = apiReports(bindings, families)
    for (const [path, expected] of api) {
      if (writeApi) {
        await mkdir(dirname(path), { recursive: true })
        await writeFile(path, expected)
      } else if (has(path) !== expected) report(path, 'S-39-packed-props', path)
    }
    for (const path of new Bun.Glob(familyDir + '/api/*.generated.md').scanSync('.'))
      if (!api.has(path)) report(path, 'S-39-extra-api-table', path)
    return {
      violations,
      notes: [
        bindings.size +
          ' runtime exports, ' +
          docs.size +
          ' component families, ' +
          api.size +
          ' declaration tables',
      ],
    }
  })
}

export default {
  name: 'api-public-contracts-families',
  description:
    'Check family ownership, evidence, component specifications and packed prop tables.',
  run: () => inspect(),
} satisfies Gate

if (import.meta.main && process.argv[2] === '--write-api') await inspect(true)
