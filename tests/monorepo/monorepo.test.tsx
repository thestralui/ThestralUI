import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { expect, test } from 'vitest'

function runBaseline() {
  const start = Date.now()
  new Array(100_000).fill(0).map(() => {
    return JSON.stringify([].concat([]).concat([]).concat([]))
  })
  return Date.now() - start
}

function median(arr: number[]) {
  const sorted = [...arr].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

function checkTimeMs(diagnostics: string) {
  const match = /^Check time:\s+(\d+(?:\.\d+)?)s\s*$/m.exec(diagnostics)
  if (!match) throw new Error('Missing TypeScript check time in extended diagnostics')
  return Number(match[1]) * 1000
}

test('converts TypeScript check time from seconds regardless of precision', () => {
  expect(checkTimeMs('Check time:     2.46s')).toBe(2460)
  expect(checkTimeMs('Check time:     0.774s\nEmit time:      0.001s')).toBe(774)
  expect(() => checkTimeMs('Total time:     1.000s')).toThrow(
    /Missing TypeScript check time/
  )
})

// warm up, then take median of 5 runs
runBaseline()
const baselines = Array.from({ length: 5 }, runBaseline)
const baseline = median(baselines)

console.info('baselines', baselines.join(', '), '→ median', baseline)

test('performance of types', { timeout: 5 * 60 * 1000 }, async () => {
  const out = execSync('bun run typecheck --extendedDiagnostics', {
    cwd: join(__dirname, '..', '..'),
  }).toString()
  const total = checkTimeMs(out)

  // uncached time to build the whole repo / time to run the baseline
  const initial = 2460 / 14

  // this should = 1 if its at baseline, 2 if 2x slower
  const slowdown = total / baseline / initial

  console.info(`\n\nTotal time: ${total}ms`)
  console.info(
    `${slowdown < 1 ? '🐇' : '🐢'} It is ${slowdown} slower than the baseline\n\n`
  )

  // threshold is somewhat loose because CI machines have variable load
  expect(slowdown).toBeLessThan(2.5)
})
