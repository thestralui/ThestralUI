import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { proveGateRejection, runFixtureGate } from './self-test'
import ts from 'typescript-api'
import { apiReports, readBindings } from './api-public-contracts-family-api'
import { evidenceIndex } from './api-public-contracts-family-evidence'
import { inheritedProps } from './api-public-contracts-prop-groups'
import { checkWebsite } from './api-public-contracts-families.gate'

test('the packed family gate rejects independent inventory, prop, scenario and evidence mutations', async () => {
  const root = await mkdtemp(
    join(tmpdir(), 'thestralui-api-public-contracts-family-test-')
  )
  const put = async (path: string, content: string) => {
    const file = join(root, path)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, content)
  }
  const name = 'api-public-contracts-families'
  try {
    await mkdir(join(root, 'ci/probes'), { recursive: true })
    await symlink(
      join(import.meta.dir, name + '.gate.ts'),
      join(root, 'ci/probes', name + '.gate.ts')
    )
    await put(
      'packages/thestralui/package.json',
      JSON.stringify({
        name: 'thestralui',
        version: '1.0.0',
        files: ['index.d.ts', 'styling.d.ts'],
        exports: {
          './button': './index.js',
          './parts': { types: './index.d.ts', default: './index.js' },
          './styling': {
            types: './styling.d.ts',
            browser: './styling.js',
            'react-native': './styling.js',
          },
          '.': {
            types: './index.d.ts',
            browser: './index.js',
            'react-native': './index.js',
          },
        },
      })
    )
    await put(
      'packages/thestralui/styling.d.ts',
      'export declare const token: string\nexport declare function Button(props: { mode: "small" | "large" }): null\n'
    )
    await put(
      'packages/thestralui/index.d.ts',
      "export { Button } from 'thestralui/styling'\n"
    )
    const doc = 'docs/reference/components/button/1.0.0.mdx'
    const story = 'apps/harness/src/families/ButtonFixture.tsx'
    const suite = 'tests/components/Button.test.tsx'
    const usage =
      "import { Button as Binding } from 'thestralui'\nBinding({mode:'small'})\n"
    await put(
      story,
      'import { Button as Binding } from \'thestralui/parts\'\nexport function ButtonFixture() { return <Binding mode="small" /> }\n'
    )
    const wrapper = 'apps/harness/src/usecases/ButtonCase.tsx'
    const imported = "import { ButtonFixture as Demo } from '../families/ButtonFixture'\n"
    await put(wrapper, imported + 'export function ButtonCase() { return <Demo /> }')
    await put(suite, "setupPage(page, { name: 'ButtonCase' })")
    const linked = () =>
      evidenceIndex([join(root, suite)], [join(root, wrapper), join(root, story)])
    const evidence = linked()
    for (const path of [wrapper, suite])
      expect(evidence.get(join(root, path))?.has('thestralui/parts:Button')).toBe(true)
    // The import exists, but a local binding supplies the tag. Merely using
    // the fixture as a value must not establish a rendered scenario either.
    await put(
      wrapper,
      imported +
        'const saved = Demo\nexport function ButtonCase(Demo) { return <Demo /> }'
    )
    const shadowed = linked()
    for (const path of [wrapper, suite])
      expect(shadowed.get(join(root, path))?.has('thestralui/parts:Button')).toBe(false)
    await put(
      suite,
      "import { test } from 'bun:test'\nimport { Button as Binding } from 'thestralui'\ntest('Small', () => Binding({mode:'small'}))\n"
    )
    await put(
      doc,
      '---\ncomponent: Button\n---\n## Button\n<PropsTable data={[{name:"mode",type:\'"small" | "large"\'}]} />\n'
    )
    const inventory = [
      {
        id: 'button',
        owner: 'thestral-ui',
        exports: [
          'thestralui:Button',
          'thestralui/styling:Button',
          'thestralui/parts:Button',
          'thestralui/button:Button',
          'thestralui/styling:token',
        ],
        doc,
        stories: [story],
        tests: [suite],
      },
    ]
    const inv = 'docs/components/inventory.json'
    await put(inv, JSON.stringify(inventory))
    const spec = 'docs/components/public/button/contract.md'
    const fm = {
      family: 'button',
      owner: 'thestral-ui',
      status: 'draft',
      since: '1.0.0',
      platforms: ['native', 'web'],
      rendering: 'client-only',
    }
    const sections = [
      '## Purpose',
      'Fixture.',
      '## Slots',
      '| None | None | No slots. |',
      '## States',
      '| Small | [case](../../../../' + suite + ') |',
      '## Tokens',
      'Configuration values.',
      '## API',
      '[Props](props.generated.md)',
      '## Evidence',
      '[Story](../../../../' + story + ') and [test](../../../../' + suite + ').',
    ]
    const clean = '---\n' + JSON.stringify(fm) + '\n---\n' + sections.join('\n\n')
    await put(spec, clean)
    await put(
      'docs/components/public/button/props.generated.md',
      [
        '# button public props',
        '',
        '## `thestralui:Button`, `thestralui/styling:Button`, `thestralui/parts:Button`, `thestralui/button:Button`',
        '',
        '| Property | Type |',
        '| --- | --- |',
        '| `mode` | `"small" \\| "large"` |',
        '',
      ].join('\n')
    )
    const tempAlias = join(root, 'temp-alias')
    await symlink(tmpdir(), tempAlias, 'dir')
    const env = { ...process.env, TMPDIR: tempAlias }
    const before = runFixtureGate(root, [name], env)
    const unrelated = 'apps/harness/src/families/SheetFixture.tsx'
    await put(unrelated, usage)
    await put(story, "import { Button } from 'elsewhere'\nButton({mode:'small'})\n")
    await put(
      suite,
      "import type { Button } from 'thestralui'\nexport type B = typeof Button\n"
    )
    await put(
      inv,
      JSON.stringify([
        {
          ...inventory[0],
          stories: [story, unrelated],
          exports: ['thestralui:Button', 'thestralui:Button'],
        },
      ])
    )
    await put(
      spec,
      clean
        .replace('## Slots', '## Parts')
        .replace('[case](../../../../' + suite + ')', '[case](../../../../unrelated.ts)')
    )
    await put('docs/components/public/button/props.generated.md', 'mode: any\n')
    await put(
      doc,
      '---\ncomponent: Button\n---\n## Button\n<PropsTable data={[{name:"other",type:"any"}]} />\n'
    )
    const after = runFixtureGate(root, [name], env)
    expect(after.status).toBe(1)
    proveGateRejection(name, before, after, /S-38-unmapped-binding/)
    expect(after.output).toContain('button ' + unrelated)
    for (const rule of [
      'S-38-unmapped-binding',
      'S-38-extra-or-duplicate-binding',
      'S-39-packed-props',
      'S-39-site-extra',
      'S-39-site-missing',
      'T-53-section-order',
      'T-53-state-scenario',
      'T-06-unrelated-story',
      'T-06-missing-test',
    ])
      expect(after.output).toContain(rule)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}, 120_000)

test('common Text props and the text family have separate paths on every filesystem', () => {
  const key = 'thestralui:Text'
  const props = new Map([['?size', 'number | undefined']])
  const reports = apiReports(
    new Map([[key, { component: true, props, parts: new Map() }]]),
    [
      {
        id: 'text',
        owner: 'thestral-ui',
        exports: [key],
        doc: null,
        stories: [],
        tests: [],
      },
    ]
  )
  expect(new Set([...reports.keys()].map((path) => path.toLowerCase())).size).toBe(2)
  expect(reports.get('docs/components/public/text/props.generated.md')).toContain(
    '(../../shared/base-text.generated.md)'
  )
  expect(reports.get('docs/components/shared/base-text.generated.md')).toContain('number')
})

function checkReference(table: string) {
  const filename = 'components.d.ts'
  const source = ts.createSourceFile(
    filename,
    `
    interface Host { inherited?: string; label?: string }
    interface Own extends Host {
      label?: string
      /** @default false */
      active?: boolean
    }
    export declare function View(props: Host): null
    export declare function Button(props: Own): null
    export declare namespace Button { function Icon(props: { tone?: "one or two" }): null }
  `,
    ts.ScriptTarget.Latest,
    true
  )
  const options = { strict: true, noLib: true, types: [] }
  const host = ts.createCompilerHost(options)
  host.getSourceFile = (path) => (path === filename ? source : undefined)
  const checker = ts.createProgram([filename], options, host).getTypeChecker()
  const exports = checker.getExportsOfModule(checker.getSymbolAtLocation(source)!)
  const bindings = readBindings(
    checker,
    ['.', './styling'].map((subpath) => ({
      pkg: { name: 'thestralui', version: '1', dir: 'packages/thestralui', packed: '.' },
      subpath,
      path: filename,
      conditions: [],
      file: source,
      exports,
    }))
  )
  const { membership, markdown } = inheritedProps(bindings)
  const errors: string[] = []
  checkWebsite(
    {
      id: 'button',
      owner: 'thestral-ui',
      exports: ['thestralui:Button'],
      doc: 'docs/reference/components/button/1.0.0.mdx',
      stories: [],
      tests: [],
    },
    bindings,
    (_, rule, detail) => errors.push(rule + ' ' + detail),
    checker,
    membership,
    {},
    '---\ncomponent: Button\n---\n## Button\n' + table
  )
  return { errors, markdown }
}

const reference = `<PropsTable inherits="view" data={[
  {name:'label', type:'string'},
  {name:'active', type:'boolean', default:false},
]} />`

test('a referenced host group covers props derived from the packed component type', () => {
  const { errors, markdown } = checkReference(reference)
  expect(errors).toEqual([])
  expect(markdown).toContain('`inherited`')
})

test('a component must document own props even when a host declares the same name and type', () => {
  const { errors } = checkReference(
    reference.replace("{name:'label', type:'string'},", '')
  )
  expect(errors).toEqual(['S-39-site-missing Button label'])
  const icon = `<PropsTable component="Button.Icon" data={[{name:'tone',type:'"one or two"'}]} />`
  expect(checkReference(icon).errors).toEqual(['S-39-site-table Button'])
  expect(checkReference(reference + '\n\n' + icon).errors).toEqual([])
  expect(
    checkReference(reference + '\n\n' + icon.replace(' or ', ' | ')).errors.join()
  ).toContain('S-39-site-type')
})

test('a table without its inherited group must document the inherited prop itself', () => {
  const { errors } = checkReference(reference.replace('inherits="view"', ''))
  expect(errors).toEqual(['S-39-site-missing Button inherited'])
})

test('an inheritance link cannot hide a wrong inline type or declared default', () => {
  const inline = reference.replace('data={[', "data={[{name:'inherited', type:'number'},")
  expect(checkReference(inline).errors).toEqual([
    'S-39-site-type Button.inherited = number / string | undefined',
  ])
  expect(
    checkReference(reference.replace('boolean', 'boolean)')).errors.join()
  ).toContain('S-39-site-type')
  const broken = reference
    .replace('default:false', 'default:true')
    .replace("type:'string'", "type:'number'")
  expect(checkReference(broken).errors).toEqual([
    'S-39-site-type Button.label = number / string | undefined',
    'S-39-site-default Button.active = true / false',
  ])
})

test('an unknown, computed or example-only group cannot satisfy the reference', () => {
  const hidden = '<PropsTable inherits="view" data={[]} />'
  const unlinked = reference.replace('inherits="view"', '')
  for (const example of [
    '{/* ' + hidden + ' */}',
    '`' + hidden + '`',
    '~~~mdx\n' + hidden + '\n~~~',
  ]) {
    expect(checkReference(example + '\n\n' + unlinked).errors).toEqual([
      'S-39-site-missing Button inherited',
    ])
  }
  for (const attr of ['inherits="unknown"', 'inherits={dynamic}', '']) {
    const mdx =
      '```tsx\n' + reference + '\n```\n' + reference.replace('inherits="view"', attr)
    expect(checkReference(mdx).errors).toContain('S-39-site-missing Button inherited')
  }
})
