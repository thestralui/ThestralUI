import ts from 'typescript-api'
import { readFileSync } from 'node:fs'
import {
  bindingType,
  componentProps,
  type DeclarationModule,
} from './api-public-contracts-declarations'

export const surfaces = ['thestralui', 'thestralui/styling']
export const familyDir = 'docs/components'
export const inventoryFile = familyDir + '/inventory.json'
export type Props = Map<string, string>
// Keep declaration identity alongside the printed snapshot. A variant can
// redeclare a host property with the same name and even the same type.
export class DeclaredProps extends Map<string, string> {
  readonly members = new Map<string, Set<ts.Symbol>>()
  readonly alternatives = new Map<string, Set<string>>()
}

export interface Binding {
  key: string
  origin: string
  symbol: ts.Symbol
  component: boolean
  props: DeclaredProps
  parts: Map<string, DeclaredProps>
  platforms: string[]
}
export interface Family {
  id: string
  owner: string
  exports: string[]
  doc: string | null
  stories: string[]
  tests: string[]
}

function readProps(
  checker: ts.TypeChecker,
  symbol: ts.Symbol,
  typeNames: Map<ts.Type, string>
) {
  const declared = new DeclaredProps()
  const props = declared.alternatives
  const shapes = componentProps(checker, symbol)
  const declaration = bindingType(checker, symbol).declaration
  for (const shape of shapes.flatMap((type) => (type.isUnion() ? type.types : [type]))) {
    for (const prop of checker.getPropertiesOfType(shape)) {
      const type = checker.getTypeOfSymbolAtLocation(prop, declaration)
      let printed = typeNames.get(type)
      if (printed === undefined) {
        printed = checker
          .typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation)
          .replace(
            /import\("([^"]+)"\)/g,
            (_, path: string) => 'import("' + path.split('/node_modules/').pop() + '")'
          )
        typeNames.set(type, printed)
      }
      const key = (prop.flags & ts.SymbolFlags.Optional ? '?' : '') + prop.name
      const members = declared.members.get(key) ?? new Set<ts.Symbol>()
      members.add(prop)
      declared.members.set(key, members)
      const set = props.get(key) ?? new Set<string>()
      set.add(printed)
      props.set(key, set)
    }
  }
  for (const [key, values] of [...props].sort(([a], [b]) => (a < b ? -1 : 1)))
    declared.set(key, [...values].sort().join(' or '))
  return { component: shapes.length > 0, props: declared }
}

export function readBindings(checker: ts.TypeChecker, modules: DeclarationModule[]) {
  const result = new Map<string, Binding>()
  const rows = new Map<ts.Symbol, ReturnType<typeof readProps>>()
  const typeNames = new Map<ts.Type, string>()
  const describe = (symbol: ts.Symbol) => {
    if (!rows.has(symbol)) rows.set(symbol, readProps(checker, symbol, typeNames))
    return rows.get(symbol)!
  }
  const route = (m: DeclarationModule) => m.pkg.name + m.subpath.slice(1)
  const ui = modules.filter((m) => m.pkg.name === 'thestralui').map(route)
  for (const name of new Set([...surfaces, ...ui])) {
    const entry = modules.find((m) => route(m) === name)
    if (!entry?.exports.length)
      throw Error('Missing packed root declarations for ' + name)
    const conditions =
      JSON.parse(readFileSync(entry.pkg.packed + '/package.json', 'utf8')).exports?.[
        entry.subpath
      ] ?? {}
    // A single export target serves both platforms without condition keys.
    const platforms =
      typeof conditions === 'string'
        ? ['web', 'native']
        : [
            ...('browser' in conditions || 'import' in conditions ? ['web'] : []),
            ...('react-native' in conditions ? ['native'] : []),
          ]
    for (const exported of [...entry.exports].sort((a, b) =>
      a.name < b.name ? -1 : 1
    )) {
      const { symbol, type, declaration } = bindingType(checker, exported)
      if (!(symbol.flags & ts.SymbolFlags.Value)) continue
      const key = name + ':' + exported.name
      const info = describe(exported)
      const parts = new Map<string, DeclaredProps>()
      if (info.component) {
        for (const part of type.getProperties()) {
          if (!/^[A-Z]/.test(part.name) || !part.declarations?.length) continue
          const child = describe(part)
          if (child.component) parts.set(part.name, child.props)
        }
      }
      result.set(key, {
        key,
        ...info,
        origin: declaration.getSourceFile().fileName.split('/node_modules/').pop()!,
        symbol,
        parts,
        platforms,
      })
    }
  }
  return result
}

function cell(s: string) {
  const fence = '`'.repeat(
    1 + Math.max(0, ...Array.from(s.matchAll(/`+/g), (m) => m[0].length))
  )
  const pad = s.includes('`') ? ' ' : ''
  return fence + pad + s.replace(/\n/g, ' ').replaceAll('|', '\\|') + pad + fence
}

export function apiReports(
  bindings: ReadonlyMap<
    string,
    { component: boolean; props: Props; parts: ReadonlyMap<string, Props> }
  >,
  families: Family[]
) {
  const reports = new Map<string, string>()
  const bases = new Map<string, Props>()
  for (const key of ['thestralui:View', 'thestralui:Text']) {
    const props = bindings.get(key)?.props
    if (props?.size) bases.set(key, props)
  }
  function table(props: Props, base?: Props) {
    const lines = ['| Property | Type |', '| --- | --- |']
    for (const [raw, value] of props) {
      if (base?.get(raw) === value) continue
      const name = raw.startsWith('?') ? raw.slice(1) + '?' : raw
      lines.push('| ' + cell(name) + ' | ' + cell(value) + ' |')
    }
    if (base) {
      const absent = [...base.keys()].filter((key) => !props.has(key))
      if (absent.length)
        lines.push(
          '| Excluded inherited properties | ' +
            absent.map((k) => cell(k.replace(/^\?/, ''))).join(', ') +
            ' |'
        )
    }
    return lines.length === 2 ? [] : lines
  }
  for (const [key, props] of bases) {
    reports.set(
      familyDir + '/shared/base-' + key.split(':')[1].toLowerCase() + '.generated.md',
      ['# ' + key, '', ...table(props), ''].join('\n')
    )
  }
  for (const f of families) {
    const grouped = new Map<string, { names: string[]; props: Props }>()
    for (const key of f.exports) {
      const binding = bindings.get(key)
      if (!binding?.component) continue
      for (const [name, props] of [
        [key, binding.props] as const,
        ...[...binding.parts].map(([part, p]) => [key + '.' + part, p] as const),
      ]) {
        const hash = JSON.stringify([...props])
        const group = grouped.get(hash) ?? { names: [], props }
        group.names.push(name)
        grouped.set(hash, group)
      }
    }
    if (!grouped.size) continue
    const lines = ['# ' + f.id + ' public props', '']
    for (const { names, props } of grouped.values()) {
      lines.push('## ' + names.map(cell).join(', '), '')
      let best: [string, Props] | undefined
      let saved = 0
      for (const base of bases) {
        let same = 0,
          missing = 0
        for (const [k, v] of base[1]) {
          if (props.get(k) === v) same++
          else if (!props.has(k)) missing++
        }
        if (same - missing > saved) {
          saved = same - missing
          best = base
        }
      }
      if (best)
        lines.push(
          'Inherits [' +
            best[0] +
            '](../../shared/base-' +
            best[0].split(':')[1].toLowerCase() +
            '.generated.md).',
          ''
        )
      lines.push(...table(props, best?.[1]), '')
      if (!props.size) lines.push('The declaration exposes no named props.', '')
    }
    reports.set(familyDir + '/public/' + f.id + '/props.generated.md', lines.join('\n'))
  }
  return reports
}
