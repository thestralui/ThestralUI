import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { proveGateRejection, runFixtureGate } from './self-test'

test('T-36 rejects literal props, defaults and rendered children in both source trees', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ui-strings-'))
  try {
    const gates = join(root, 'repo/ci/probes')
    const ui = join(root, 'code/ui/button/src')
    const core = join(root, 'code/core/web/src')
    await Promise.all([gates, ui, core].map((dir) => mkdir(dir, { recursive: true })))
    await symlink(
      join(import.meta.dir, 'ui-strings.gate.ts'),
      join(gates, 'ui-strings.gate.ts')
    )
    await writeFile(
      join(ui, 'Button.tsx'),
      `
      const sheet = '.viewport { scrollbar-width: none }'
      const css = <style>{sheet}</style>
      const compiled = React.createElement('style', null, sheet)
      const closeLabel = 'Debug only'
      function control(closeLabel) {
        return <Button aria-label={closeLabel} title={state === 'ready' ? messages.ready : messages['button.close']}>{' '}{props.children}</Button>
      }
    `
    )
    await writeFile(
      join(core, 'view.test.tsx'),
      'const fixture = <View>Test-only text</View>'
    )
    const clean = runFixtureGate(root, ['ui-strings'])
    expect(clean.status, clean.output).toBe(0)

    await writeFile(
      join(ui, 'Button.tsx'),
      `
      const closeLabel = 'Delete'
      const copy = { title: 'Archive' }
      Box.defaultProps = { placeholder: 'Type here' }
      class Input { static defaultProps = { accessibilityLabel: 'Enter code' } }
      const Field = styled(Input, { placeholder: 'Write here' } as const)
      createComponent({ defaultProps: { title: 'Details' } })
      function Button({ label = 'Region', placeholder: hint = 'Search' }) {
        return <Box aria-label="Close" accessibilityLabel={label ?? 'Dismiss'}
          title={enabled ? 'Enabled' : messages.disabled} placeholder={hint}>
          Save changes
          {active && 'Ready'}
          <Input {...{ placeholder: 'Filter' }} />
          <Button aria-label={closeLabel} {...copy} />
        </Box>
      }`
    )
    await writeFile(
      join(core, 'view.ts'),
      "const node = React.createElement(View, { title: `Value ${n}` }, 'Confirm')"
    )
    const seeded = runFixtureGate(root, ['ui-strings'])
    expect(seeded.status, seeded.output).toBe(1)
    proveGateRejection('ui-strings', clean, seeded, /16 findings/)
    for (const literal of [
      'Region',
      'Search',
      'Close',
      'Dismiss',
      'Enabled',
      'Save changes',
      'Ready',
      'Filter',
      'Value',
      'Confirm',
      'Delete',
      'Archive',
      'Type here',
      'Enter code',
      'Write here',
      'Details',
    ]) {
      expect(seeded.output).toContain(literal)
    }
    expect(seeded.output).toContain('16 findings')
    expect(seeded.output).toContain('code/core/web/src/view.ts:')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
