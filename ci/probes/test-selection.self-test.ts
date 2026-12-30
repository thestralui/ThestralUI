import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { proveGateRejection, runFixtureGate, withSourceFixture } from './self-test'

const gate = 'test-selection'
withSourceFixture(gate, (root) => {
  const dir = join(root, 'packages/core/src/__tests__')
  mkdirSync(dir, { recursive: true })
  const clean = [
    "import * as vitest from 'vitest'",
    "import { test as scenario } from '@playwright/test'",
    "vitest.it('mentions test.skip() and xit()', () => {})",
    "scenario('enabled', async () => { await page.skip() })",
    '// test.only("commented out")',
    "vitest.it('enabled options', { only: false, skip: false }, () => {})",
    "vitest.it.each([row])('data case', value => value.skip())",
  ].join('\n')
  const path = join(dir, 'example.spec.tsx')
  writeFileSync(path, clean)
  const before = runFixtureGate(root, [gate])

  const seeds = [
    "vitest.it.concurrent.only.each([1])('unit', () => {})",
    "vitest.describe.skipIf(disabled)('environment', () => {})",
    "test.runIf(enabled)('conditional', () => {})",
    "test.fails('expected failure', () => {})",
    "suite.todo('unfinished')",
    "scenario.describe.serial.only('browser group', () => {})",
    "scenario('browser case', () => { if (broken) scenario.fixme() })",
    "scenario['skip'](browserName === 'webkit', 'legacy')",
    "vitest.it('disabled option', { skip: true }, () => {})",
    "suite('focused suite option', { only: true }, () => {})",
    "vitest.it('pending option', { ['todo']: pending }, () => {})",
    "vitest.test('known failure option', { fails: true }, () => {})",
    "vitest.it('runtime skip', context => context.skip())",
    "vitest.it('renamed runtime skip', ({ skip: skipCase }) => skipCase())",
    "scenario('runtime browser skip', async ({}, info) => info.skip())",
  ]
  writeFileSync(path, [clean, ...seeds].join('\n'))
  writeFileSync(
    join(dir, 'detox.js'),
    "describe('native', () => { xit('device case', () => {}) })"
  )
  const seeded = runFixtureGate(root, [gate])
  assert.equal(seeded.status, 1, seeded.output)
  proveGateRejection(gate, before, seeded, /detox\.js:1 \[test-selection\/xit\]/)
  assert(seeded.output.includes('16 findings'), seeded.output)
  for (const [index, rule] of [
    'only',
    'skipIf',
    'runIf',
    'fails',
    'todo',
    'only',
    'fixme',
    'skip',
    'skip',
    'only',
    'todo',
    'fails',
    'skip',
    'skip',
    'skip',
  ].entries()) {
    assert(
      seeded.output.includes(`example.spec.tsx:${index + 8} [test-selection/${rule}]`),
      seeded.output
    )
  }
  assert(seeded.output.includes('detox.js:1 [test-selection/xit]'), seeded.output)
  assert(
    seeded.output.includes("scenario('browser case') > if (broken) > scenario.fixme()"),
    seeded.output
  )
})
