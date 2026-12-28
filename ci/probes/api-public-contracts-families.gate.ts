import { existsSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, relative, resolve } from 'node:path'
import ts from 'typescript-api'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'
import type { PropGroup } from '../../docs/prop-groups'
import { inheritedProps } from './api-public-contracts-prop-groups'
import { siteTypeMatches, declaredDefault } from './api-public-contracts-site-types'
import { bindingType, withPackedDeclarations } from './api-public-contracts-declarations'
import {
  apiReports,
  familyDir,
  inventoryFile,
  readBindings,
  type Binding,
  type Family,
  type DeclaredProps,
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

export function checkWebsite(
  f: Family,
  bindings: Map<string, Binding>,
  report: (path: string, rule: string, site: string) => void,
  checker: ts.TypeChecker,
  groups: ReturnType<typeof inheritedProps>['membership'],
  defaults: Record<string, Record<string, string>>,
  page: string
) {
  const doc = f.doc
  if (!doc || !doc.startsWith(latestDocs) || !doc.endsWith('.mdx') || !page) {
    report(inventoryFile, 'S-38-site-doc', f.id)
    return
  }
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/u.exec(page)?.[1] ?? ''
  const main = /^component:[ \t]*(.+)$/m.exec(frontmatter)?.[1]?.trim() ?? ''
  const candidates = f.exports
    .map((key) => bindings.get(key))
    .filter((b): b is Binding => !!b?.component)
  if (!main || !candidates.some((b) => b.key.endsWith(':' + main))) {
    report(inventoryFile, 'S-38-site-doc', f.id)
    return
  }
  const tables = mdxTables(page)
  const seen = new Map<
    string,
    { props: DeclaredProps; listed: Set<string>; references: Set<string> }
  >()
  for (const { heading, rows, dynamic, component, inherits } of tables) {
    const title = heading.replace(/[`<>]/g, '').split(/[ (]/)[0]
    const name = component || (heading === 'API reference' ? main : title)
    const [root, part, nested] = name.split('.')
    // Reference examples use the themed umbrella export. Its variants can
    // differ from those of the unstyled package, even for the same part.
    const binding =
      candidates.find((b) => b.key === 'thestralui:' + root) ??
      candidates.find((b) => b.key.endsWith(':' + root))
    const props = part ? binding?.parts.get(part) : binding?.props
    if (!props || nested || dynamic) report(doc, 'S-39-site-table', heading || name)
    if (!props) continue
    const entry = seen.get(name) ?? {
      props,
      listed: new Set<string>(),
      references: new Set<string>(),
    }
    seen.set(name, entry)
    const available = new Set(groups.get(props)?.values())
    for (const key of inherits) {
      if (!available.has(key as PropGroup) || entry.references.has(key))
        report(doc, 'S-39-site-table', name + ' inherits ' + key)
      entry.references.add(key)
    }
    for (const row of rows) {
      if (entry.listed.has(row.name))
        report(doc, 'S-39-site-duplicate', heading + '.' + row.name)
      entry.listed.add(row.name)
      const key = props.has(row.name) ? row.name : '?' + row.name
      const expectedType = props.get(key)
      if (!expectedType) report(doc, 'S-39-site-extra', heading + '.' + row.name)
      else if (!siteTypeMatches(checker, props, key, name, row.type))
        report(
          doc,
          'S-39-site-type',
          heading + '.' + row.name + ' = ' + row.type + ' / ' + expectedType
        )
      const runtime = defaults[name]?.[row.name]
      if (row.defaultValue !== undefined || runtime !== undefined) {
        const expected = declaredDefault(checker, props, key) ?? runtime
        const clean = (s: string) =>
          s
            .trim()
            .replace(/^`(.*)`$/, '$1')
            .replace(/^(['"])(.*)\1$/, '$2')
        if (
          expected === undefined ||
          row.defaultValue === undefined ||
          clean(expected) !== clean(row.defaultValue)
        )
          report(
            doc,
            'S-39-site-default',
            name + '.' + row.name + ' = ' + row.defaultValue + ' / ' + expected
          )
      }
    }
  }
  if (!seen.has(main)) report(doc, 'S-39-site-table', main)
  for (const [name, { props, listed, references }] of seen) {
    const missing = new Set<string>()
    for (const key of props.keys()) {
      const prop = key.replace(/^\?/, '')
      const group = groups.get(props)?.get(key)
      if (!listed.has(prop) && !(group && references.has(group))) missing.add(prop)
    }
    if (missing.size)
      report(doc, 'S-39-site-missing', name + ' ' + [...missing].sort().join(', '))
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
    const { membership, markdown } = inheritedProps(bindings)
    const defaults = JSON.parse(has(familyDir + '/prop-defaults.json') || '{}')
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
      checkWebsite(
        f,
        bindings,
        report,
        checker,
        membership,
        defaults,
        f.doc ? has(f.doc) : ''
      )
      const path = familyDir + '/public/' + f.id + '/contract.md'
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
            t.startsWith('tests/e2e/native/') && components.some((b) => related(t, b))
        )
      )
        report(path, 'T-53-native-scenario', f.id)
      if (
        !linkPaths(section('API'), path).includes(
          familyDir + '/public/' + f.id + '/props.generated.md'
        )
      )
        report(path, 'S-39-api-link', f.id)
    }
    for (const key of bindings.keys())
      if (!seen.has(key)) report(inventoryFile, 'S-38-unmapped-binding', key)
    for (const path of new Bun.Glob(familyDir + '/public/*/contract.md').scanSync('.'))
      if (!docs.has(path)) report(path, 'T-53-extra-spec', path)
    const api = apiReports(bindings, families)
    if (markdown.trim() !== '# Inherited props')
      api.set(familyDir + '/shared/inherited.generated.md', markdown)
    for (const [path, expected] of api) {
      if (writeApi) {
        await mkdir(dirname(path), { recursive: true })
        await writeFile(path, expected)
      } else if (has(path) !== expected) report(path, 'S-39-packed-props', path)
    }
    for (const directory of ['public/*', 'shared']) {
      const tables = new Bun.Glob(familyDir + '/' + directory + '/*.generated.md')
      for (const path of tables.scanSync('.')) {
        if (!api.has(path)) report(path, 'S-39-extra-api-table', path)
      }
    }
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
