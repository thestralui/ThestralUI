import { expect, test } from 'bun:test'
import { cp, mkdir, readFile, symlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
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
    await withGateFixture('ci/probes/fixtures/source', gate, async (root) => {
      const workspace = 'code/ui/components-test'
      const dir = join(root, workspace)
      await cp(workspace, dir, {
        recursive: true,
        filter: (entry) => !entry.endsWith('/node_modules'),
      })
      await mkdir(join(root, 'scripts'), { recursive: true })
      for (const entry of [
        'tsconfig.json',
        'node_modules',
        'scripts/lib',
        'code/core',
        'code/packages',
        'code/test-app',
        'code/ui/dialog',
        'code/ui/spinner',
      ]) {
        await symlink(resolve(entry), join(root, entry))
      }
      if (gate === 'touch-target-native') {
        await mkdir(join(root, 'ci/baselines'), { recursive: true })
        const baseline = 'ci/baselines/touch-target-native.json'
        await cp(baseline, join(root, baseline))
      }
      const before = runFixtureGate(root, [gate])
      const path = join(dir, file)
      const contents = await readFile(path, 'utf8')
      expect(contents).toContain(original)
      await writeFile(path, contents.replace(original, mutation))
      proveGateRejection(gate, before, runFixtureGate(root, [gate]), diagnostic)
    })
  },
  180_000
)
