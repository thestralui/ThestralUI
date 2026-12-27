import { readFileSync } from 'node:fs'
import type { Gate } from './run'
import { bandLimits, readBaseBudget } from './web-budget-base'
import { readWebBudgets } from './web-size-policy'

type Limits = Map<string, number | null>
type Manifest = (value: Record<string, unknown>) => Limits

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw Error('Expected a budget object')
  return value as Record<string, unknown>
}

function limit(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0)
    throw Error(`Invalid budget: ${String(value)}`)
  return value
}

const starter = 'code/starters/zero-runtime/size-baseline.json'
const runtime = 'code/comparisons/web-runtime-baseline.json'
const manifests: Record<string, Manifest> = {
  'code/comparisons/styled-view-size-baseline.json': (data) =>
    new Map(['gzip', 'ceiling'].map((key) => [key, limit(data[key])])),
  [starter]: (data) => {
    const rows: Limits = new Map()
    for (const [metric, value] of Object.entries(object(data.thresholds)))
      rows.set(`thresholds/${metric}`, limit(value))
    for (const [integration, tiers] of Object.entries(object(data.baseline))) {
      for (const [tier, metrics] of Object.entries(object(tiers))) {
        for (const [metric, value] of Object.entries(object(metrics))) {
          rows.set(
            `baseline/${integration}/${tier}/${metric}`,
            value === null ? null : limit(value)
          )
        }
      }
    }
    return rows
  },
  'code/comparisons/entry-size-baseline.json': (data) =>
    new Map(
      Object.entries(object(data.entries)).map(([label, row]) => [
        label,
        limit(object(row).gzip),
      ])
    ),
  'code/comparisons/size-bands.json': (data) =>
    new Map(
      Object.entries(data).map(([pkg, name]) => {
        if (typeof name !== 'string' || !Object.hasOwn(bandLimits, name))
          throw Error(`Unknown band for ${pkg}: ${name}`)
        return [pkg, bandLimits[name as keyof typeof bandLimits]]
      })
    ),
  'code/comparisons/default-app-size-baseline.json': (data) =>
    new Map(['libraryGzip', 'coldGzip'].map((key) => [key, limit(data[key])])),
  [runtime]: (data) => {
    const rows: Limits = new Map()
    for (const [metric, row] of Object.entries(object(data.budgets))) {
      const { baseline, allowance } = object(row)
      rows.set(
        metric + '/baseline',
        baseline === 'PENDING-MEASUREMENT' ? null : limit(baseline)
      )
      rows.set(metric + '/allowance', limit(allowance))
    }
    return rows
  },
}

export default {
  name: 'web-budget-policy',
  description: 'Reject removed or loosened web budgets against the reviewed predecessor.',
  async run() {
    readWebBudgets()
    const failures: string[] = []
    for (const [path, extract] of Object.entries(manifests)) {
      const candidate = extract(object(JSON.parse(readFileSync(path, 'utf8'))))
      const previous = readBaseBudget(path)
      if (previous === undefined) continue
      const base = extract(object(previous))
      for (const [key, before] of base) {
        const after = candidate.get(key)
        if (after === undefined) failures.push(`${path} ${key}: removed budget`)
        else if (before !== null && (after === null || after > before))
          failures.push(`${path} ${key}: ${after ?? 'pending'} exceeds base ${before}`)
        else if (path === starter && before === null && after !== null)
          failures.push(
            `${path} ${key}: new starter metric requires exact first measurement`
          )
      }
      // performance-budgets measures newly declared entries and basket ceilings at their own gates.
      // The older starter only has measurements for its fixed integration matrix.
      if (path === starter) {
        for (const key of candidate.keys())
          if (!base.has(key)) failures.push(`${path} ${key}: unmeasured starter budget`)
      }
    }
    if (failures.length) throw Error(failures.join('\n'))
    return {
      violations: [],
      notes: ['Size and runtime limits checked against the base revision.'],
    }
  },
} satisfies Gate
