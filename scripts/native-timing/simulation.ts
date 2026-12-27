import { timing } from './config'
import studio from './fixtures/studio-rounds.json'
import { admission, classify, compare, type Verdict } from './statistics'

// All six 12-press/12-swipe observations, interleaved, from the Studio low-end
// calibration on 2026-12-27 (d81f665d7 vs runner-only 223856e8c). Both builds
// had matching native and token package hashes. The outlier remains in the pool.
// Draw whole rounds so frame, input and miss noise stay correlated. There are
// too few historical runs to model host drift or guarantee performance in the field.
export function simulate(changes = 500) {
  let state = 0x5ed013
  function draw(n: number) {
    return Array.from({ length: n }, () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return studio[Math.floor((state / 2 ** 32) * studio.length)]
    })
  }

  let admissions = 0
  let falseAlarms = 0
  let detected = 0
  let aboveParity = 0
  let inconclusive = 0
  let slowInconclusive = 0
  let admittedFalseAlarms = 0
  let admittedDetected = 0
  for (let experiment = 0; experiment < changes; experiment++) {
    // Count admission separately. Suppressing all denied experiments would give
    // the timing classifier a misleadingly tiny false-alarm rate and hide power.
    const allowed = admission(draw(timing.aaRounds), draw(timing.aaRounds)).admitted
    if (allowed) admissions++
    let good: Verdict = 'INCONCLUSIVE'
    let slow: Verdict = 'INCONCLUSIVE'
    let caught = false
    let sensitive = false
    for (let attempt = 0; attempt < timing.attempts; attempt++) {
      if (good !== 'INCONCLUSIVE' && slow !== 'INCONCLUSIVE') break
      const cap = timing.looks[timing.looks.length - 1]
      const a = draw(cap)
      const b = draw(cap)
      for (const n of timing.looks) {
        const result = compare(a.slice(0, n), b.slice(0, n))
        if (good === 'INCONCLUSIVE') good = result.verdict
        if (slow === 'INCONCLUSIVE') {
          // Medians and both order-statistic endpoints are scale equivariant.
          // Reuse the same draws for the paired +5% press latency experiment.
          // A failure in an unrelated metric earns no detection credit.
          const verdicts = result.metrics.map((m) => {
            if (m.journey !== 'press' || m.metric !== 'p95InputToCommitMs')
              return m.verdict
            const lower = m.lower * 1.05
            const verdict = classify(lower, m.upper * 1.05, m.tolerance)
            if (lower > 1 + 1e-12) sensitive = true
            if (verdict === 'FAIL') caught = true
            return verdict
          })
          if (verdicts.includes('FAIL')) slow = 'FAIL'
          else if (!verdicts.includes('INCONCLUSIVE')) slow = 'PASS'
        }
        if (good !== 'INCONCLUSIVE' && slow !== 'INCONCLUSIVE') break
      }
    }
    if (good === 'FAIL') {
      falseAlarms++
      if (allowed) admittedFalseAlarms++
    }
    if (caught) {
      detected++
      if (allowed) admittedDetected++
    }
    if (sensitive) aboveParity++
    if (good === 'INCONCLUSIVE') inconclusive++
    if (slow === 'INCONCLUSIVE') slowInconclusive++
  }
  return {
    changes,
    admissions,
    falseAlarms,
    detected,
    aboveParity,
    inconclusive,
    slowInconclusive,
    falseAlarmRate: falseAlarms / changes,
    powerAtFivePercent: detected / changes,
    // A single admission attempt gives an auditable lower bound on the
    // end-to-end detection rate. Report raw classifier performance separately.
    admittedDetectionsPerChange: admittedDetected / changes,
    admittedFalseAlarmRate: admissions ? admittedFalseAlarms / admissions : null,
    admittedPowerAtFivePercent: admissions ? admittedDetected / admissions : null,
  }
}
