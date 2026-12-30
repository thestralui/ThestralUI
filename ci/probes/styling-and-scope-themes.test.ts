import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { proveGateRejection, runFixtureGate } from './self-test'

const fields = {
  color: '$ink',
  background: '#fff',
  'color-hover': '$ink',
  'background-hover': '#eee',
  'background-active': '#eee',
  'color-focus': '$ink',
  'outline-color': '$ink',
  'border-color': '$ink',
  'border-color-disabled': '$ink',
  'placeholder-color': '$ink',
  'accent-color': '#fff',
  'accent-background': '$ink',
}
const pack = {
  tokens: { color: { ink: '#222' } },
  themes: Object.fromEntries(
    [
      'light',
      'dark',
      'light_red',
      'dark_red',
      'light_yellow',
      'dark_yellow',
      'light_green',
      'dark_green',
    ].map((name) => [name, { ...fields }])
  ),
}
const themePath = 'packages/content/themes/src/generated.ts'

async function checkMutation(gate: string, source: string, expected: RegExp[]) {
  const root = await mkdtemp(join(tmpdir(), 'styling-and-scope-themes-'))
  try {
    const dir = join(root, 'ci/probes')
    await mkdir(dir, { recursive: true })
    await mkdir(join(root, 'packages/content/themes/src'), { recursive: true })
    await mkdir(join(root, 'packages/content/presets/src'), { recursive: true })
    await symlink(join(import.meta.dir, gate + '.gate.ts'), join(dir, gate + '.gate.ts'))
    for (const path of [
      themePath,
      'packages/content/themes/src/generated-v5.ts',
      'packages/content/themes/src/generated-v5-subtle.ts',
      'packages/content/presets/src/v5.ts',
      'packages/content/presets/src/v5-subtle.ts',
      'packages/content/presets/src/v6.ts',
    ]) {
      const file = join(root, path)
      await mkdir(dirname(file), { recursive: true })
      await writeFile(
        file,
        'export const { themes, tokens } = ' +
          JSON.stringify(pack) +
          '\nexport const defaultConfig = { themes, tokens }'
      )
    }
    for (const path of [
      'packages/content/themes/src/tokens.ts',
      'packages/content/themes/src/v5-tokens.ts',
    ]) {
      await writeFile(
        join(root, path),
        'export const tokens = ' + JSON.stringify(pack.tokens)
      )
    }
    const run = () => runFixtureGate(root, [gate])
    const before = run()
    expect(before.status, before.output).toBe(0)
    await writeFile(join(root, themePath), source)
    const after = run()
    expect(after.status, after.output).toBe(1)
    proveGateRejection(gate, before, after, expected[0])
    for (const pattern of expected) expect(after.output).toMatch(pattern)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('token validation rejects duplicate names, missing twins and roles, and cyclic, missing or cross-domain aliases', async () => {
  const mutant = structuredClone(pack)
  mutant.themes.light.color = '$color-hover'
  mutant.themes.light['color-hover'] = '$color'
  mutant.themes.dark.color = '$missing'
  mutant.themes.dark_green.color = '$space.2'
  delete mutant.themes.light_green
  delete (mutant.themes.dark_red as Partial<typeof fields>)['outline-color']
  const source =
    'export const themes = ' +
    JSON.stringify(mutant.themes).replace('"light":', '"light": {}, "light":')
  await checkMutation('styling-and-scope-theme-tokens', source, [
    /duplicate key light/,
    /alias cycle/,
    /missing alias target/,
    /wrong token domain/,
    /dark_green has no opposite scheme/,
    /outline-color absent from dark_red/,
  ])
})

test('contrast gate catches unreadable text, translucent focus, muted text and a failing status subtheme', async () => {
  const mutant = structuredClone(pack)
  mutant.themes.light.color = '#fff'
  mutant.themes.dark['outline-color'] = '#0000'
  mutant.themes.light['placeholder-color'] = '#bbb'
  mutant.themes.light['border-color-disabled'] = '#7777'
  mutant.themes.dark_green.color = '#eee'
  await checkMutation(
    'styling-and-scope-theme-contrast',
    'export const themes = ' + JSON.stringify(mutant.themes),
    [
      /light color\/background #fff on #fff = 1.000:1 < 4.5:1/,
      /dark outline-color\/background #0000 on #fff = 1.000:1 < 3:1/,
      /light placeholder-color\/background #bbb on #fff = 1.920:1 < 4.5:1/,
      /light border-color-disabled\/background #7777 on #fff = .* < 3:1/,
      /dark_green color\/background #eee on #fff/,
    ]
  )
})
