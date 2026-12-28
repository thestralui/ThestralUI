import { expect, test } from 'bun:test'
import { cp, mkdir, readFile, symlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { withComponentFixture } from './component-fixture'
import { proveGateRejection, runFixtureGate, withGateFixture } from './self-test'

test.each([
  [
    'component-accessibility',
    'A11yFieldSemantics.web.test.tsx',
    '<Switch aria-label="承認" required />',
    '<Switch aria-label="承認" />',
    /Expected the element to have attribute:[\s\S]*aria-required/,
  ],
  [
    'touch-target-native',
    'TouchTarget.native.test.tsx',
    'circular size={size} aria-label="Add"',
    'circular size={size} width={12} height={12} minWidth={12} minHeight={12} maxWidth={12} maxHeight={12} hitSlop={0} aria-label="Add"',
    /new .*\[T-14\/native-touch-target\] Button xl 12x12/,
  ],
] as const)(
  '%s rejects the rendered regression',
  async (gate, file, original, mutation, diagnostic) => {
    await withComponentFixture(gate, async (root) => {
      await symlink(resolve('apps/harness'), join(root, 'apps/harness'))
      if (gate === 'touch-target-native') {
        await mkdir(join(root, 'repo/ci/baselines'), { recursive: true })
        const baseline = 'repo/ci/baselines/touch-target-native.json'
        await cp(baseline, join(root, baseline))
      }
      const before = runFixtureGate(root, [gate])
      const path = join(root, 'code/ui/components-test', file)
      const contents = await readFile(path, 'utf8')
      expect(contents).toContain(original)
      await writeFile(path, contents.replace(original, mutation))
      proveGateRejection(gate, before, runFixtureGate(root, [gate]), diagnostic)
    })
  },
  180_000
)

test('touch-target-native reports the Vitest exit code and setup error', async () => {
  const gate = 'touch-target-native'
  await withGateFixture('repo/ci/probes/fixtures/source', gate, async (root) => {
    await mkdir(join(root, 'code/ui/components-test'), { recursive: true })
    await writeFile(
      join(root, 'bun'),
      "#!/bin/sh\nprintf '\\nVitest starting\\n'\necho 'Setup failed' >&2\nexit 7\n",
      { mode: 0o755 }
    )
    const result = runFixtureGate(root, [gate], {
      ...process.env,
      PATH: `${root}:${process.env.PATH}`,
    })
    expect(result.status, result.output).toBe(1)
    expect(result.output).toContain(
      'FAIL touch-target-native — Vitest failed for TouchTarget.native.test.tsx (exit 7)'
    )
    expect(result.output).toContain('Vitest starting')
    expect(result.output).toContain('Setup failed')
  })
})
