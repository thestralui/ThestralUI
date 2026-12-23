import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { proveGateRejection, runFixtureGate } from './self-test'
import { apiReports } from './api-public-contracts-family-api'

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
    await mkdir(join(root, 'scripts/gates'), { recursive: true })
    await symlink(
      join(import.meta.dir, name + '.gate.ts'),
      join(root, 'scripts/gates', name + '.gate.ts')
    )
    for (const [id, pkg] of [
      ['core', '@thestralui/core'],
      ['button', 'thestralui'],
    ]) {
      await put(
        'code/' + id + '/package.json',
        JSON.stringify({
          name: pkg,
          version: '1.0.0',
          files: ['index.d.ts'],
          exports: {
            ...(id === 'button' && {
              './parts': { types: './index.d.ts', default: './index.js' },
            }),
            '.': {
              types: './index.d.ts',
              browser: './index.js',
              'react-native': './index.js',
            },
          },
        })
      )
      await put(
        'code/' + id + '/index.d.ts',
        id === 'core'
          ? 'export declare const token: string\nexport declare function Button(props: { mode: "small" | "large" }): null\n'
          : "export { Button } from '@thestralui/core'\n"
      )
    }
    const doc = 'docs/reference/components/button/1.0.0.mdx'
    const story = 'code/test-app/src/families/ButtonFixture.tsx'
    const suite = 'code/ui/components-test/Button.test.tsx'
    const usage =
      "import { Button as Binding } from 'thestralui'\nBinding({mode:'small'})\n"
    await put(story, usage.replace("from 'thestralui'", "from 'thestralui/parts'"))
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
          '@thestralui/core:Button',
          '@thestralui/core:token',
        ],
        doc,
        stories: [story],
        tests: [suite],
      },
    ]
    const inv = 'docs/components/inventory.json'
    await put(inv, JSON.stringify(inventory))
    const spec = 'docs/components/button.md'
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
      '| Small | [case](../../' + suite + ') |',
      '## Tokens',
      'Configuration values.',
      '## API',
      '[Props](api/button.generated.md)',
      '## Evidence',
      '[Story](../../' + story + ') and [test](../../' + suite + ').',
    ]
    const clean = '---\n' + JSON.stringify(fm) + '\n---\n' + sections.join('\n\n')
    await put(spec, clean)
    await put(
      'docs/components/api/button.generated.md',
      [
        '# button public props',
        '',
        '## `thestralui:Button`, `@thestralui/core:Button`',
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
    const unrelated = 'code/test-app/src/families/SheetFixture.tsx'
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
        .replace('[case](../../' + suite + ')', '[case](../../unrelated.ts)')
    )
    await put('docs/components/api/button.generated.md', 'mode: any\n')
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
  expect(reports.get('docs/components/api/text.generated.md')).toContain(
    '(base-text.generated.md)'
  )
  expect(reports.get('docs/components/api/base-text.generated.md')).toContain('number')
})
