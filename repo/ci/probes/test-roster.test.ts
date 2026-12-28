import { expect, test } from 'bun:test'
import { mkdir, readFile, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { rosterSuites } from './roster-suites'
import { proveGateRejection, runFixtureGate, withGateFixture } from './self-test'
import { recordRoster } from './test-roster.gate'

async function prepareVitestFixture(root: string) {
  await symlink(
    join(import.meta.dir, '../../../node_modules'),
    join(root, 'node_modules')
  )
  await mkdir(join(root, 'repo/ci/gates'), { recursive: true })
  await writeFile(join(root, 'package.json'), '{"type":"module"}')
  return join(root, 'repo/ci/gates/test-roster.json')
}

test('uses the checkout ignore rules when a parent directory ignores docs', async () => {
  await withGateFixture(
    join(import.meta.dir, 'fixtures/source'),
    'test-roster',
    async (parent) => {
      const root = join(parent, 'checkout')
      const docs = join(root, 'docs')
      await mkdir(docs, { recursive: true })
      await writeFile(join(parent, '.gitignore'), 'docs/\n')
      await writeFile(join(root, '.gitignore'), 'generated.spec.ts\n')
      await writeFile(join(root, 'package.json'), '{}')
      for (const name of ['catalog.spec.ts', 'generated.spec.ts']) {
        await writeFile(join(docs, name), "import { test } from '@playwright/test'")
      }
      expect(rosterSuites(root).flatMap((suite) => suite.files)).toEqual([
        'docs/catalog.spec.ts',
      ])
    }
  )
})

test('collects nested Playwright files with their nearest runner config', async () => {
  await withGateFixture(
    join(import.meta.dir, 'fixtures/source'),
    'test-roster',
    async (root) => {
      const nested = join(root, 'visual')
      await mkdir(nested)
      await writeFile(join(root, 'package.json'), '{}')
      for (const cwd of [root, nested]) {
        await writeFile(join(cwd, 'playwright.config.ts'), 'export default {}')
        await writeFile(
          join(cwd, 'case.spec.ts'),
          "import { test } from '@playwright/test'"
        )
      }
      const suites = rosterSuites(root).filter((suite) => suite.runner === 'playwright')
      expect(suites.map(({ cwd, args, files }) => ({ cwd, args, files }))).toEqual([
        { cwd: root, args: ['case.spec.ts'], files: ['case.spec.ts'] },
        { cwd: nested, args: ['case.spec.ts'], files: ['visual/case.spec.ts'] },
      ])
    }
  )
})

test('collects parameterized and skipped registrations and rejects replacements, duplicates and shrinking records', async () => {
  await withGateFixture(
    join(import.meta.dir, 'fixtures/source'),
    'test-roster',
    async (root) => {
      const file = join(root, 'cases.test.ts')
      const manifest = await prepareVitestFixture(root)
      const suite = (rows: string[]) =>
        `import { describe, test } from 'vitest'
       describe('registrations', () => {
         test.each(${JSON.stringify(rows)})('case %s', () => {})
         test.skip('pending', () => {})
       })`
      await writeFile(file, suite(['one']))
      await recordRoster(root)
      await writeFile(file, suite(['one', 'two']))
      await recordRoster(root)
      const snapshot = await readFile(manifest, 'utf8')
      expect(JSON.parse(snapshot).vitest.unit['cases.test.ts']).toEqual([
        'registrations > case one',
        'registrations > case two',
        'registrations > pending',
      ])
      const before = runFixtureGate(root, ['test-roster'])
      await writeFile(file, suite(['two', 'two', 'new']))
      const after = runFixtureGate(root, ['test-roster'])
      proveGateRejection('test-roster', before, after, /\[missing-case\].*case one/)
      expect(after.output).toMatch(/\[duplicate-case\].*case two/)
      expect(after.output).toMatch(/\[unregistered-case\].*case new/)
      await expect(recordRoster(root)).rejects.toThrow(/missing-case/)
      expect(await readFile(manifest, 'utf8')).toBe(snapshot)
    }
  )
}, 90_000)

test('rosters named and standalone Vitest type cases and rejects missing or empty type tests', async () => {
  await withGateFixture(
    join(import.meta.dir, 'fixtures/source'),
    'test-roster',
    async (root) => {
      const manifest = await prepareVitestFixture(root)
      const file = join(root, 'props.test-d.ts')
      const header = "import { expectTypeOf } from 'vitest'"
      const first = "expectTypeOf<{ id: string }>().toHaveProperty('id')"
      const second = "expectTypeOf<{ id: string }>().not.toHaveProperty('name')"
      await writeFile(file, [header, first, second].join('\n'))
      await writeFile(
        join(root, 'mixed.test-d.ts'),
        `import { describe, it, expectTypeOf } from 'vitest'
         describe('props', () => {
           it('has an id', () => { ${first} })
         })
         ${second}
         // ${first}`
      )
      await recordRoster(root)
      const snapshot = JSON.parse(await readFile(manifest, 'utf8'))
      expect(snapshot.vitest.unit).toEqual({
        'props.test-d.ts': [first, second].sort(),
        'mixed.test-d.ts': ['props > has an id', second].sort(),
      })
      const before = runFixtureGate(root, ['test-roster'])
      await writeFile(file, [header, first].join('\n'))
      proveGateRejection(
        'test-roster',
        before,
        runFixtureGate(root, ['test-roster']),
        /props\.test-d\.ts \[missing-case\].*toHaveProperty\('name'\)/
      )
      for (const empty of [header, '']) {
        await writeFile(file, empty)
        proveGateRejection(
          'test-roster',
          before,
          runFixtureGate(root, ['test-roster']),
          /No registered cases in vitest file props\.test-d\.ts/
        )
      }
    }
  )
}, 90_000)

test('reports the workspace build step and the unresolved import when collection fails', async () => {
  await withGateFixture(
    join(import.meta.dir, 'fixtures/source'),
    'test-roster',
    async (root) => {
      const manifest = await prepareVitestFixture(root)
      await writeFile(manifest, '{}')
      await writeFile(
        join(root, 'case.test.ts'),
        "import { test } from 'vitest'\nimport './dist/missing.mjs'\ntest('case', () => {})"
      )
      const result = runFixtureGate(root, ['test-roster'])
      expect(result.status).toBe(1)
      expect(result.output).toContain('bun run build:js')
      expect(result.output).toContain('dist/missing.mjs')
    }
  )
}, 90_000)
