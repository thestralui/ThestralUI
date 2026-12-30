import { expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compareContracts, verifyReleaseSurfaces } from './api-public-contracts-api.gate'
import { proveGateRejection, runFixtureGate } from './self-test'

test('a first release requires its exact plan and reviewed packed declarations', () => {
  const root = mkdtempSync(join(tmpdir(), 'thestralui-first-release-'))
  try {
    const data = join(root, 'repo/ci/gates/api')
    const name = '@test/new'
    const version = '4.1.0'
    const packed = join(root, 'node_modules', name)
    const next = { name, version, packed, dir: 'packages/ui/new' }
    mkdirSync(packed, { recursive: true })
    mkdirSync(join(data, 'reports'), { recursive: true })
    writeFileSync(
      join(packed, 'package.json'),
      JSON.stringify({ name, version, types: './index.d.ts' })
    )
    const declaration = join(packed, 'index.d.ts')
    writeFileSync(declaration, 'export declare const widget: number;')
    const plan = {
      package: name,
      from: null,
      to: version,
      change: 'Initial release',
      note: 'Import widget from @test/new.',
    }
    expect(compareContracts([], [next], [plan], true, root)).toEqual([])
    expect(compareContracts([], [next], [plan], 'release', root)).toEqual([])
    for (const invalid of [
      [],
      [{ ...plan, package: '@test/other' }],
      [{ ...plan, from: '4.0.0' }],
      [{ ...plan, to: '4.2.0' }],
      [{ ...plan, change: 'Other' }],
      [{ ...plan, note: ' ' }],
    ]) {
      expect(compareContracts([], [next], invalid, 'release', root)).toMatchObject([
        { rule: 'api-release-reference-missing' },
      ])
    }
    expect(compareContracts([next], [next], [plan], 'release', root)).toContainEqual(
      expect.objectContaining({ rule: 'version-advance' })
    )
    // Outside the release preview a checkout may carry the pinned version.
    expect(compareContracts([next], [next], [plan], false, root)).not.toContainEqual(
      expect.objectContaining({ rule: 'version-advance' })
    )
    // Unscoped workspace packages match their @thestralui-scoped release pin.
    const pinned = { ...next, name: '@thestralui/widget' }
    const unscoped = { ...next, name: 'widget' }
    expect(
      compareContracts([pinned], [unscoped], [], false, root).map((v) => v.rule)
    ).not.toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^(api-release-reference-missing|api-package-removed)$/),
      ])
    )
    // A package the release never publishes needs no release pin.
    const manifest = join(packed, 'package.json')
    const original = readFileSync(manifest, 'utf8')
    writeFileSync(
      manifest,
      JSON.stringify({ ...JSON.parse(original), skipPublish: true })
    )
    expect(
      compareContracts([], [next], [], false, root).map((v) => v.rule)
    ).not.toContain('api-release-reference-missing')
    writeFileSync(manifest, original)
    writeFileSync(declaration, 'export declare const widget: string;')
    expect(compareContracts([], [next], [plan], 'release', root)).toMatchObject([
      { rule: 'api-report-drift' },
    ])
    rmSync(declaration)
    expect(compareContracts([], [next], [plan], 'release', root)).toContainEqual(
      expect.objectContaining({ rule: 'api-missing-declaration' })
    )
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}, 30_000)

test('S-34/S-35/T-56/P-60 reject seeded declaration, subpath, version, CSS and token breaks', () => {
  const root = mkdtempSync(join(tmpdir(), 'thestralui-api-fixture-'))
  const cwd = process.cwd()
  try {
    process.chdir(root)
    const name = '@test/widget'
    const old = join(root, 'release/node_modules', name)
    const next = join(root, 'packages/ui/widget')
    const data = join(root, 'repo/ci/gates/api')
    const releaseHistory = join(root, 'devtools/cli/tests/package-migration/release')
    mkdirSync(releaseHistory, { recursive: true })
    const gate = join(import.meta.dir, 'api-public-contracts-api.gate.ts')
    const manifest = {
      name,
      version: '1.0.0',
      exports: {
        '.': { types: './api.d.ts' },
        './legacy': { types: './legacy.d.ts' },
        './theme.css': './theme.css',
        './tokens': { types: './tokens.d.ts' },
        './tokens.json': './tokens.json',
      },
    }
    mkdirSync(old, { recursive: true })
    mkdirSync(join(data, 'reports'), { recursive: true })
    mkdirSync(join(root, 'ci/probes'), { recursive: true })
    mkdirSync(join(root, 'node_modules/@test'), { recursive: true })
    symlinkSync('../../retired', join(root, 'node_modules/@test/retired'), 'dir')
    writeFileSync(join(old, 'package.json'), JSON.stringify(manifest))
    writeFileSync(
      join(old, 'api.d.ts'),
      'export type Color = "red" | "blue"; export declare const paint: (color: Color) => void; export { paint as legacyPaint, paint as mode }; export type Marker<T extends string | number> = {mark: true};'
    )
    writeFileSync(join(old, 'legacy.d.ts'), 'export { legacyPaint } from "./api";')
    writeFileSync(
      join(old, 'theme.css'),
      '.widget, .colour\\:red, [data-label=".literal"] {color: red}'
    )
    writeFileSync(join(old, 'tokens.json'), '{"fg":{"$type":"color"}}')
    writeFileSync(
      join(old, 'tokens.d.ts'),
      'export declare const tokens: { size: { button: number } };'
    )
    cpSync(old, next, { recursive: true })
    const archived = join(releaseHistory, 'release-declarations.tar.gz')
    execFileSync('tar', ['-czf', archived, '-C', join(root, 'release'), 'node_modules'])
    writeFileSync(
      join(releaseHistory, 'releases.json'),
      JSON.stringify({
        declarationsSha256: createHash('sha256')
          .update(readFileSync(archived))
          .digest('hex'),
        packages: { [name]: { version: '1.0.0', sha256: '0'.repeat(64) } },
      })
    )
    writeFileSync(join(releaseHistory, 'migrations.json'), '[]')
    const candidate = { ...manifest, version: '1.0.1' }
    const original = {
      name,
      packed: old,
      version: manifest.version,
      dir: 'release/widget',
    }
    const actual = {
      name,
      packed: next,
      version: candidate.version,
      dir: 'packages/ui/widget',
    }
    writeFileSync(
      join(root, 'ci/probes/api-public-contracts-api.gate.ts'),
      `
      import {compareContracts} from ${JSON.stringify(gate)}
      export default {name:'api-public-contracts-api', description:'Compare the fixture declarations', run:async () => ({
        violations: compareContracts([${JSON.stringify(original)}], [${JSON.stringify(actual)}], []), notes:[]
      })}
    `
    )
    writeFileSync(join(next, 'package.json'), JSON.stringify(candidate))
    expect(compareContracts([original], [actual], [], true)).toEqual([])
    const before = runFixtureGate(root, ['api-public-contracts-api'])
    writeFileSync(
      join(next, 'api.d.ts'),
      readFileSync(join(old, 'api.d.ts'), 'utf8') +
        '\nexport declare const stagedOnly: boolean;'
    )
    expect(() => verifyReleaseSurfaces([actual])).toThrow(
      'Added export . types stagedOnly'
    )
    writeFileSync(
      join(next, 'api.d.ts'),
      'export type Color = "red"; export declare const paint: (color: Color) => void; export declare const newPaint: typeof paint; export type { paint as mode }; export type Marker<T extends string> = {mark: true};'
    )
    writeFileSync(
      join(next, 'theme.css'),
      '.replacement, [data-label=".changed"] {color: red}'
    )
    writeFileSync(join(next, 'tokens.json'), '{"fg":{"$type":"number"}}')
    writeFileSync(
      join(next, 'tokens.d.ts'),
      'export declare const tokens: { size: { button: string; icon: number } };'
    )
    const changed = {
      ...candidate,
      exports: {
        '.': manifest.exports['.'],
        './theme.css': './theme.css',
        './tokens': manifest.exports['./tokens'],
        './tokens.json': './tokens.json',
      },
    }
    writeFileSync(join(next, 'package.json'), JSON.stringify(changed))
    const result = runFixtureGate(root, ['api-public-contracts-api'])
    expect(result.status).toBe(1)
    proveGateRejection(
      'api-public-contracts-api',
      before,
      result,
      /Removed subpaths .\/legacy/
    )
    for (const text of [
      'api-report-drift',
      'Removed subpaths ./legacy',
      'Removed classes widget',
      'Removed classes colour:red',
      'Changed token ./tokens.json.fg from color to number',
      'Changed token ./tokens types tokens.size.button from number to string',
      'Added token ./tokens types tokens.size.icon',
      'Added export . types newPaint',
      'Changed value contract . types paint',
      'Removed export . types legacyPaint',
      'Narrowed type . types Color',
      'Narrowed type arguments . types Marker',
      'Export became type-only . types mode',
    ])
      expect(result.output).toContain(text)
    expect(result.output).not.toContain('Removed classes literal')

    const changes = [
      ...result.output.matchAll(
        /\[api-breaking\] @test\/widget: (.*?) \([a-f0-9]{64}\)/g
      ),
    ].map(([, change]) => change)
    const notes = changes.map((change) => ({
      package: name,
      from: '1.0.0',
      to: '2.0.0',
      change,
      note: 'Use the replacement v2 widget contract.',
    }))
    writeFileSync(join(releaseHistory, 'migrations.json'), JSON.stringify(notes))
    writeFileSync(
      join(next, 'package.json'),
      JSON.stringify({ ...changed, version: '2.0.0' })
    )
    actual.version = '2.0.0'
    expect(compareContracts([original], [actual], notes, true)).toEqual([])
    actual.version = '1.0.0'
    expect(() => verifyReleaseSurfaces([actual])).toThrow('must advance past 1.0.0')
  } finally {
    process.chdir(cwd)
    rmSync(root, { recursive: true, force: true })
  }
}, 120_000)

function compareFixture(
  before: string,
  after: string,
  {
    oldPeer = '',
    nextPeer = '',
    checkReport = false,
    entry = 'index.d.ts',
  }: {
    oldPeer?: string
    nextPeer?: string
    checkReport?: boolean | ((text: string) => string)
    entry?: 'index.d.ts' | 'index.ts'
  } = {}
) {
  const root = mkdtempSync(join(tmpdir(), 'thestralui-api-contract-'))
  function install(
    side: string,
    name: string,
    version: string,
    source: string,
    file = 'index.d.ts'
  ) {
    const packed = join(root, side, 'node_modules', name)
    mkdirSync(packed, { recursive: true })
    writeFileSync(
      join(packed, 'package.json'),
      JSON.stringify({ name, version, types: './' + file })
    )
    writeFileSync(join(packed, file), source)
    return { name, version, packed, dir: name }
  }
  try {
    if (oldPeer || nextPeer) {
      install('old', '@test/native', '1.0.0', oldPeer)
      install('next', '@test/native', '1.0.0', nextPeer)
    }
    const old = [install('old', '@test/widget', '1.0.0', before, entry)]
    const next = install(
      'next',
      '@test/widget',
      '1.0.1',
      checkReport ? before : after,
      entry
    )
    if (!checkReport) return compareContracts(old, [next], [], 'release')
    const cwd = process.cwd()
    process.chdir(root)
    try {
      mkdirSync('repo/ci/gates/api/reports', { recursive: true })
      expect(compareContracts(old, [next], [], true)).toEqual([])
      const reportFile = 'repo/ci/gates/api/reports/test--widget.api'
      if (typeof checkReport === 'function')
        writeFileSync(reportFile, checkReport(readFileSync(reportFile, 'utf8')))
      const originalReport = readFileSync(reportFile, 'utf8')
      writeFileSync(join(next.packed, entry), after)
      const findings = compareContracts(old, [next], [])
      expect(readFileSync(reportFile, 'utf8')).toEqual(originalReport)
      return findings
    } finally {
      process.chdir(cwd)
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

const nativePeer =
  'declare class Node { private brand: void } export type Instance = Node;'
const view = `
  import type { Instance } from '@test/native'
  interface ViewComponent {
    (props: { ref?: Instance }): Element
    staticConfig: { Component: typeof View }
  }
  export declare const View: ViewComponent
`

test.each([
  ['whitespace only', nativePeer.replace('private brand', 'private  brand')],
  ['comment only', nativePeer.replace('private brand', 'private /* native */ brand')],
  [
    'equivalent instance behind a recursive static',
    nativePeer.replace('= Node;', '= Node | never;'),
  ],
])('preserves typeof View across copies with %s', (_, editedPeer) => {
  expect(
    compareFixture(view, view, { oldPeer: nativePeer, nextPeer: editedPeer })
  ).toEqual([])
})

test.each(['  extends', ' /* native */ extends'])(
  'an exported declaration with %s keeps its reviewed report',
  (text) => {
    const before =
      'declare class Node {} export declare class Document extends Node { private brand: void }'
    expect(
      compareFixture(before, before.replace(' extends', text), { checkReport: true })
    ).toEqual([])
  }
)

const literalReport =
  'export type Color = "light blue"; export declare const sample: Color;'
test.each([
  ['literal contents', literalReport, literalReport.replace('light blue', 'lightblue')],
  [
    'template tail',
    'export type Tone = `tone${string} light blue`;',
    'export type Tone = `tone${string} lightblue`;',
  ],
  [
    'a line break separating members',
    'export interface Props { readonly\ntext: string }',
    'export interface Props { readonly text: string }',
  ],
])('the reviewed report detects changed %s', (_, before, after) => {
  expect(
    compareFixture(before, after, { checkReport: true }).map(({ rule }) => rule)
  ).toContain('api-report-drift')
})

test.each([
  ['binding name', (s: string) => s.replace('sample = ', 'other = ')],
  ['entry path', (s: string) => s.replace('] index.d.ts', '] old.d.ts')],
  ['extra binding', (s: string) => s + 'extra = extra: boolean\n'],
  ['unterminated comment', (s: string) => s.trimEnd() + ' /*\n'],
] as const)('the reviewed report detects a corrupted %s', (_, corrupt) => {
  expect(
    compareFixture(literalReport, literalReport, { checkReport: corrupt }).map(
      ({ rule }) => rule
    )
  ).toEqual(['api-report-drift'])
})

test('report boundaries inside a template literal stay part of that declaration', () => {
  const before =
    'export type Color = `light\nsample = blue`; export declare const sample: Color;'
  expect(
    compareFixture(before, before.replace('Color =', 'Color  ='), { checkReport: true })
  ).toEqual([])
})

test('propagates a tightened peer contract through an unchanged export', () => {
  const consume =
    'export declare function handle(event: import("@test/native").Event): void;'
  const findings = compareFixture(consume, consume, {
    oldPeer: 'export type Event = "press" | "move";',
    nextPeer: 'export type Event = "press";',
  })
  expect(findings.map(({ rule }) => rule)).toEqual(['api-breaking'])
  expect(findings[0]?.message).toContain('handle')
})

function props(members: string) {
  return `export interface WidgetProps { id: string; ${members} }
          export declare function Widget(props: WidgetProps): Element;`
}
const patchCases = [
  ['removed export', 'export declare const mode: string;', 'export {};', ['mode']],
  [
    'removed optional prop',
    props('label?: string'),
    props(''),
    ['Widget', 'WidgetProps'],
  ],
  [
    'renamed prop',
    props('label?: string'),
    props('title?: string'),
    ['Widget', 'WidgetProps'],
  ],
  ['new required prop', props(''), props('label: string'), ['Widget', 'WidgetProps']],
  [
    'optional prop made required',
    props('label?: string'),
    props('label: string'),
    ['Widget', 'WidgetProps'],
  ],
  [
    'narrowed prop',
    props('label: string | number'),
    props('label: string'),
    ['Widget', 'WidgetProps'],
  ],
  [
    'narrowed parameter',
    'export declare function paint(value: string | number): void;',
    'export declare function paint(value: string): void;',
    ['paint'],
  ],
  [
    'changed literal with significant whitespace',
    'export declare function paint(value: "light blue"): void;',
    'export declare function paint(value: "lightblue"): void;',
    ['paint'],
  ],
  [
    'changed nominal input',
    'declare class A { private brand: void } declare class B { private brand: void } export declare function paint(value: A): void;',
    'declare class A { private brand: void } declare class B { private brand: void } export declare function paint(value: B): void;',
    ['paint'],
  ],
  [
    'retargeted alias of distinct same-name private classes',
    'declare namespace A { class Node { private brand: void } } declare namespace B { class Node { private brand: void } } export type Input = A.Node; export declare function paint(value: Input): void;',
    'declare namespace A { class Node { private brand: void } } declare namespace B { class Node { private brand: void } } export type Input = B.Node; export declare function paint(value: Input): void;',
    ['paint', 'Input'],
  ],
  [
    'widened return',
    'export declare function read(): string;',
    'export declare function read(): string | undefined;',
    ['read'],
  ],
  [
    'tightened generic constraint',
    'export type Key<T extends string | number> = { id: number };',
    'export type Key<T extends string> = { id: number };',
    ['Key'],
  ],
  [
    'narrowed member inside a generic type',
    'export type Box<T> = { value: T | undefined };',
    'export type Box<T> = { value: T };',
    ['Box'],
  ],
  [
    'tightened generic function constraint',
    'export declare function count<T extends string | number>(): number;',
    'export declare function count<T extends string>(): number;',
    ['count'],
  ],
  [
    'removed overload',
    'export declare function parse(value: string): string; export declare function parse(value: number): number;',
    'export declare function parse(value: string): string;',
    ['parse'],
  ],
  [
    'removed compound static',
    'export declare const Dialog: { (): Element; Trigger: () => Element };',
    'export declare const Dialog: { (): Element };',
    ['Dialog'],
  ],
] as const

test.each(patchCases)('classifies %s as breaking', (_, before, after, exports) => {
  const findings = compareFixture(before, after)
  const breaking = findings.filter(({ rule }) => rule === 'api-breaking')
  for (const name of exports) {
    expect(breaking.map(({ message }) => message).join('\n')).toMatch(
      new RegExp(`\\b${name}\\b`)
    )
  }
})

test('an added optional prop is an addition in a patch', () => {
  const findings = compareFixture(props(''), props('label?: string'))
  expect([...new Set(findings.map(({ rule }) => rule))]).toEqual(['api-addition-version'])
  const messages = findings.map(({ message }) => message).join('\n')
  expect(messages).toMatch(/\bWidget\b/)
  expect(messages).toMatch(/\bWidgetProps\b/)
})

test('adding an optional prop alongside an unchanged nominal input is still an addition', () => {
  const ref = 'ref?: import("@test/native").Instance;'
  const findings = compareFixture(props(ref), props(ref + ' label?: string;'), {
    oldPeer: nativePeer,
    nextPeer: nativePeer,
  })
  expect([...new Set(findings.map(({ rule }) => rule))]).toEqual(['api-addition-version'])
  const messages = findings.map(({ message }) => message).join('\n')
  expect(messages).toMatch(/\bWidget\b/)
  expect(messages).toMatch(/\bWidgetProps\b/)
})

const keyed = (symbol: string, members: string) =>
  `export declare const ${symbol}: unique symbol;
   export type Dynamic = { [${symbol}]: true };
   export interface WidgetProps { id: string; variant?: Dynamic; ${members} }
   export declare function Widget(props: WidgetProps): Element;`

test('an addition in a file that declares a unique symbol key is still an addition', () => {
  const findings = compareFixture(keyed('brand', ''), keyed('brand', 'label?: string;'))
  expect([...new Set(findings.map(({ rule }) => rule))]).toEqual(['api-addition-version'])
})

const generic = (members: string) =>
  `export interface Settings { id: string; ${members} }
   export type Box<T extends string = string> = { value: T; read(): T; settings: Settings };
   export interface WidgetProps { box?: Box }
   export declare function Widget(props: WidgetProps): Element;`

test('a generic type that uses its parameter keeps an optional addition to a type it references an addition', () => {
  const findings = compareFixture(generic(''), generic('label?: string;'))
  expect([...new Set(findings.map(({ rule }) => rule))]).toEqual(['api-addition-version'])
})

const conditional = (members: string) =>
  `export interface Settings { id: string; ${members} }
   export interface Driver<C> { settings: Settings; config: C }
   export type Extract<E> = E extends { default: Driver<infer C> } ? C : never
   export type Config<E> = { animations: Driver<Extract<E>> }
   export declare function create<E>(input: E): Config<E>;`

test('an unchanged generic conditional over a type that gained an optional field is an addition', () => {
  const findings = compareFixture(conditional(''), conditional('label?: string;'))
  expect(findings.map(({ rule }) => rule)).not.toContain('api-breaking')
})

test('an unchanged generic conditional over a narrowed type is breaking', () => {
  const findings = compareFixture(
    conditional('label?: string;'),
    conditional('label: string;')
  )
  expect(findings.map(({ rule }) => rule)).toContain('api-breaking')
  expect(findings.map(({ message }) => message).join('\n')).toMatch(/\bConfig\b/)
})

test('retargeting a unique symbol key to a new symbol is breaking', () => {
  const findings = compareFixture(keyed('brand', ''), keyed('mark', ''))
  expect(findings.map(({ rule }) => rule)).toContain('api-breaking')
  expect(findings.map(({ message }) => message).join('\n')).toMatch(/\bWidget\b/)
})

const sourceConfig = `
  class Node { private brand!: void }
  class OtherNode { private brand!: void }
  interface Renderer<T> { current: T; children: Renderer<T>[] }
  declare const renderer: Renderer<Node>
  declare const otherRenderer: Renderer<OtherNode>
  const keys = ["small", "large"]
  const read = (): "current" | "legacy" => "current"
  export const config = { renderer, read: read, keys: keys }
`

test('a source config keeps its recursive value when another field narrows its return', () => {
  const next = sourceConfig.replace('(): "current" | "legacy"', '(): "current"')
  expect(compareFixture(sourceConfig, next, { entry: 'index.ts' })).toEqual([])
})

test('a source config keeps an inferred string array across an initializer edit', () => {
  const next = sourceConfig.replace('["small", "large"]', '["small", "large", "medium"]')
  expect(compareFixture(sourceConfig, next, { entry: 'index.ts' })).toEqual([])
})

test.each([
  ['widened output', sourceConfig.replace('(): "current" | "legacy"', '(): string')],
  [
    'rebound private origin',
    sourceConfig.replace('{ renderer,', '{ renderer: otherRenderer,'),
  ],
])('a source config reports a %s', (_, next) => {
  const findings = compareFixture(sourceConfig, next, { entry: 'index.ts' })
  expect(findings.map(({ rule }) => rule)).toEqual(['api-breaking'])
  expect(findings[0]?.message).toContain('config')
})

test('a source config detects a widened return through property shorthand', () => {
  const before = sourceConfig.replace('read: read', 'read')
  const next = before.replace('(): "current" | "legacy"', '(): string')
  expect(
    compareFixture(before, next, { entry: 'index.ts' }).map(({ rule }) => rule)
  ).toEqual(['api-breaking'])
})

test('a source function preserves dependent generic constraints across a body edit', () => {
  const before = `
    type Selector<A, R> = (value: A) => R
    export function select<A, S extends Selector<A, any>>(value: A, selector: S): ReturnType<S> {
      const result = selector(value)
      return result
    }
  `
  const next = before.replaceAll('result', 'selected')
  expect(compareFixture(before, next, { entry: 'index.ts' })).toEqual([])
})
