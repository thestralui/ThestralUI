import { describe, expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { proveGateRejection, runFixtureGate } from './self-test'
import { requiredComponent } from './styling-and-scope-style-files'

const cleanButton = `export const ButtonFrame = styled(View, {
  backgroundColor: 'background hover:background-hover',
  bg: 'black',
  borderRadius: 'sm',
  px: '2.5',
  color: '$foreground',
  gap: 0,
})`
const cssPath = 'code/core/web/reset.css'

async function fixture(
  name: string,
  inspect: (root: string, clean: ReturnType<typeof runFixtureGate>) => Promise<void>
) {
  const root = await mkdtemp(join(tmpdir(), 'styling-and-scope-style-test-'))
  try {
    for (const dir of ['core/core', 'core/web', 'ui/button/src', 'compiler', 'packages'])
      await mkdir(join(root, 'code', dir), { recursive: true })
    await mkdir(join(root, 'packages/content/fonts'), { recursive: true })
    await writeFile(join(root, requiredComponent), cleanButton)
    for (const path of [cssPath, 'code/core/core/reset.css'])
      await writeFile(
        join(root, path),
        ':where(.is_View, .tm-button) > span + i { margin: 0; color: var(--color); }'
      )
    const gatePath = join(root, 'ci/probes', name + '.gate.ts')
    await mkdir(dirname(gatePath), { recursive: true })
    await symlink(join(import.meta.dir, name + '.gate.ts'), gatePath)
    const clean = runFixtureGate(root, [name])
    expect(clean.status, clean.output).toBe(0)
    await inspect(root, clean)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

describe('Styling and scope policy', () => {
  test('finds raw values in styled defaults, variants, flat clauses, JSX, native styles and CSS', async () => {
    const name = 'styling-and-scope-style-literals'
    await fixture(name, async (root, clean) => {
      await writeFile(
        join(root, requiredComponent),
        cleanButton +
          `
        const sizes = { md: { px: 17 } }
        const Card = styled(View, { color: "color hover:#c00", variants: { size: sizes } })
        const style = { borderRadius: -8 }
        const Badge = () => <div style={style}><svg><path fill="red" /></svg></div>
        const row = StyleSheet.create({ item: { gap: 13, borderRadius: '50%' } })
        const Child = styled(View, {}).resolve(() => ({ backgroundColor: 'rgb(0,0,0)' }))
      `
      )
      await writeFile(
        join(root, cssPath),
        '.tm-badge { margin: calc(var(--space) + 4px); border-radius: var(--radius, 5px); border-top-left-radius: 50%; color: blue; }'
      )
      const result = runFixtureGate(root, [name])
      expect(result.status, result.output).toBe(1)
      proveGateRejection(name, clean, result, /px: 17/)
      expect(result.output.match(/^  new /gm)).toHaveLength(11)
      for (const expression of [
        'px: 17',
        'hover:#c00',
        'borderRadius: -8',
        'fill: "red"',
        'gap: 13',
        "borderRadius: '50%'",
        'border-top-left-radius: 50%',
        'rgb(0,0,0)',
        'var(--space) + 4px',
        'var(--radius, 5px)',
        'color: blue',
      ])
        expect(result.output).toContain(expression)
    })
  }, 120_000)

  test('rejects each unowned selector branch and siblings escaping the root', async () => {
    const name = 'styling-and-scope-style-scope'
    await fixture(name, async (root, clean) => {
      await writeFile(
        join(root, cssPath),
        `
        @keyframes spin { from { opacity: 0 } to { opacity: 1 } }
        @media screen {
          .tm-item, body { color: inherit }
          :is(.tm-box, main) { color: inherit }
          :not(.tm-box) { color: inherit }
          [data-thestralui-id] > b ~ span { color: inherit }
          :scope ~ p { color: inherit }
          .is_View { & + aside { color: inherit } }
        }
      `
      )
      const result = runFixtureGate(root, [name])
      expect(result.status, result.output).toBe(1)
      proveGateRejection(name, clean, result, /component: body/)
      expect(result.output.match(/^  new /gm)).toHaveLength(5)
      for (const selector of [
        'body',
        ':is(.tm-box, main)',
        ':not(.tm-box)',
        ':scope ~ p',
        '& + aside',
      ])
        expect(result.output).toContain('component: ' + selector)
    })
  }, 120_000)

  test('fails the canary when its required component styles cannot be mutated', async () => {
    const name = 'styling-and-scope-style-canary'
    await fixture(name, async (root, clean) => {
      await writeFile(join(root, requiredComponent), 'export const ButtonFrame = View')
      const result = runFixtureGate(root, [name])
      expect(result.status, result.output).toBe(1)
      proveGateRejection(name, clean, result, /Cannot locate ButtonFrame styles/)
      expect(result.output).toContain(
        'Cannot locate ButtonFrame styles in ' + requiredComponent
      )
      await rm(join(root, requiredComponent))
      const missing = runFixtureGate(root, [name])
      expect(missing.status, missing.output).toBe(1)
      expect(missing.output).toContain(requiredComponent)
    })
  }, 120_000)
})

test('SelectViewport preserves its ten-pixel radius in both shipped config generations', () => {
  const { SelectViewport } = require('thestralui/select')
  const token = SelectViewport.staticConfig.defaultProps.borderRadius
  expect(token).toBe('5')
  for (const { tokens } of [
    require('@thestralui/config/v5'),
    require('@thestralui/config/v6'),
  ]) {
    expect(tokens.radius[token]).toBe(10)
  }
})
