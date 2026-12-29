#!/usr/bin/env bun
/**
 * Profile the runtime build of the benchmark before the React tree mounts.
 * The page init script installs the timer on the shared runtime. The renderer
 * prints its per-label totals 50 ms after the last render.
 *
 * Start the dev server in apps/benchmarks/thestralui-bench with
 * EXTRACT=0 npx vite --port 9106. Set PORT here if using another port.
 * Run bun apps/benchmarks/profile-getsplitstyles.ts for group and heavy,
 * or pass scenario names on the command line.
 */

import { sourceRevision } from '../../repo/release/lib/source-revision.mjs'
import { writeFileSync, mkdirSync } from 'fs'
import { join } from 'path'

const ALL_SCENARIOS = ['simple', 'rich', 'group', 'heavy', 'animated'] as const
type Scenario = (typeof ALL_SCENARIOS)[number]

const targets =
  (process.argv.slice(2).filter((a) => !a.startsWith('--')) as Scenario[]) ?? []
const scenarios: Scenario[] = targets.length > 0 ? targets : ['group', 'heavy']

// keep the dataset small so we capture HOT-FRAME breakdown, not throughput.
// per-render getSplitStyles cost is the same; we just want enough renders to
// average noise out without blowing past playwright's 60s ceiling.
const SCALE = 50
const PORT = Number(process.env.PORT || 9106)

async function profileScenario(scenario: Scenario) {
  const { chromium } = await import('playwright')
  const browser = await chromium.launch()
  const page = await browser.newPage()

  let printed = ''
  page.on('console', (msg) => {
    if (msg.type() !== 'info') return
    const txt = msg.text()
    if (txt.includes('per-type') && txt.includes('total')) {
      printed = txt
    }
  })

  // run ONLY the target scenario, so the auto-print carries timings attributable
  // to one scenario. shared/bench.ts filters allScenarios by ?scenario=; it has
  // never read ?skip=, so the old skip list silently profiled all five and
  // labelled the result with one scenario's name.
  const url = `http://localhost:${PORT}/?scale=${SCALE}&scenario=${scenario}`

  // The browser runs this before application imports, so the timer and
  // its registration need to be self-contained.
  await page.addInitScript(() => {
    const timings: Record<string, number> = {}
    const typesOfRuns = new Set<string>()
    let runs = 0
    let start = performance.now()
    function time(strings: TemplateStringsArray, ...vars: any[]) {
      const elapsed = performance.now() - start
      let tag = ''
      strings.forEach((str, i) => {
        tag += str + (vars[i] !== undefined ? vars[i] : '')
      })
      // collapse before-prop-${keyInit} into a single bucket per prop key
      // so the printout isn't one row per key. keyInit is already the bucket.
      typesOfRuns.add(tag)
      runs++
      timings[tag] ??= 0
      timings[tag] += elapsed
      start = performance.now()
    }
    ;(time as any).print = function () {
      const typeRuns = runs / typesOfRuns.size
      let totalTime = 0
      const out = [
        `Ran ${typeRuns} per-type, ${runs} total`,
        ...[...typesOfRuns].map((name) => {
          if (name.endsWith('(ignore)')) return ''
          const avg = `avg ${`${timings[name] / typeRuns}`.slice(0, 9).padEnd(9)}ms`
          const total = timings[name]
          totalTime += total
          return `${name.slice(0, 40).padStart(41)} | ${avg} | total ${total}ms`
        }),
        `                                              total ${totalTime}ms`,
      ].join('\n')
      console.info(out)
      // also stash on window so we can read it deterministically
      ;(globalThis as any).__timerOutput = out
      return out
    }
    const realm = globalThis as Record<symbol, { version: number; profile?: typeof time }>
    const key = Symbol.for('thestralui.runtime')
    const runtime = (realm[key] ??= { version: 1 })
    if (runtime.version !== 1) throw new Error('Incompatible ThestralUI runtime')
    runtime.profile = time
  })

  console.log(`  → profiling ${scenario} @ scale=${SCALE} ...`)
  await page.goto(url)
  await page.waitForSelector('#bench-start', { timeout: 30_000 })
  await page.click('#bench-start')

  // wait for the bench-results to show up. that's the marker that mount+rerender
  // both completed. then wait a bit more for the 50ms auto-print + flush.
  await page.waitForSelector(`#bench-result-${scenario}-rerender`, { timeout: 120_000 })
  await page.waitForFunction(() => (globalThis as any).__timerOutput, { timeout: 5_000 })

  const fromWindow: string = await page.evaluate(() => (globalThis as any).__timerOutput)
  printed = printed || fromWindow

  await browser.close()
  return printed
}

async function main() {
  // confirm server is up
  try {
    const r = await fetch(`http://localhost:${PORT}/`)
    if (!r.ok) throw new Error('not ok')
  } catch {
    console.error(`✗ runtime thestralui-bench dev server not running on :${PORT}`)
    console.error(`  start it with:`)
    console.error(
      `    cd apps/benchmarks/thestralui-bench && EXTRACT=0 npx vite --port ${PORT}`
    )
    process.exit(1)
  }

  const { commit, tree } = sourceRevision(join(import.meta.dirname, '../..'))
  const outDir = join(import.meta.dirname, 'output', 'profile')
  mkdirSync(outDir, { recursive: true })

  for (const s of scenarios) {
    const out = `commit=${commit} tree=${tree}\n${await profileScenario(s)}`
    console.log('')
    console.log(`════ ${s} ════`)
    console.log(out)
    const path = join(outDir, `${s}.txt`)
    writeFileSync(path, out)
    console.log(`(written to ${path})`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
