import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { exceedsBudget } from '../../scripts/lib/budget.mjs'
import { assertGateFails } from './self-test'

test('the bundle budget rejects a seeded regression', async () => {
  const root = await mkdtemp(join(tmpdir(), 'thestralui-budget-'))
  const path = 'code/comparisons/styled-view-size-baseline.json'
  try {
    await mkdir(join(root, dirname(path)), { recursive: true })
    await writeFile(join(root, path), JSON.stringify({ raw: 50, gzip: 10, ceiling: 10 }))
    await assertGateFails(
      root,
      'budget-integrity',
      (fixture) =>
        writeFile(
          join(fixture, path),
          JSON.stringify({ raw: 50, gzip: 11, ceiling: 10 })
        ),
      /gzip 11 exceeds 10/
    )
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('size and performance budgets reject missing, NaN and negative metrics and baselines', () => {
  expect(exceedsBudget(10, 10)).toBe(false)
  expect(exceedsBudget(11, 10)).toBe(true)
  for (const invalid of [JSON.parse('{}').missing, NaN, -1, Infinity]) {
    expect(() => exceedsBudget(invalid, 10)).toThrow('Invalid budget metric')
    expect(() => exceedsBudget(10, invalid)).toThrow('Invalid budget metric')
  }
})
