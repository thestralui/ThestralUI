import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'
import { bandLimits, readBaseBudget } from './web-budget-base'
import { readWebBudgets, type PackedEntry, type WebBudgets } from './web-size-policy'

const entryFile = 'tests/perf/web/entry-size-baseline.json'
const bandFile = 'tests/perf/web/size-bands.json'
const worker = join(import.meta.dir, '../../tests/perf/web/check-entry-sizes.mts')
type References = { node: string; zlib: string; entries: Record<string, PackedEntry> }
type Measurements = References & {
  marginal: Record<string, number>
  violations: Violation[]
}

// Keep the original packed reference immutable. Later exports receive the
// same first-measurement, type, growth and removal checks as the original set.
export function packedReferences(reference: References, policy?: WebBudgets): References {
  const entries = { ...reference.entries }
  for (const [key, entry] of Object.entries(policy?.entries ?? {})) {
    if (Object.hasOwn(entries, key))
      throw Error('Duplicate packed entry budget for ' + key)
    entries[key] = entry
  }
  return { ...reference, entries }
}

export function measureEntries(root: string): Measurements & {
  stylesheets: Record<string, string[]>
} {
  return JSON.parse(
    execFileSync('node', [worker], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    })
  )
}

export function checkEntries(
  measured: Measurements,
  reference: References,
  bands: Record<string, string>,
  base?: References,
  policy?: ReturnType<typeof readWebBudgets>
) {
  const violations = measured.violations.slice()
  const issue = (rule: string, key: string, message: string, path = entryFile) =>
    violations.push({ rule, path, snippet: key, message })
  if (reference.node !== measured.node || reference.zlib !== measured.zlib)
    throw Error(
      `Packed size reference needs Node ${reference.node} and zlib ${reference.zlib}`
    )
  for (const [key, bytes] of Object.entries(measured.entries)) {
    const first = reference.entries[key]
    if (!first) {
      issue('missing-packed-entry', key, `Missing packed size budget for ${key}`)
      continue
    }
    if (
      !Number.isSafeInteger(first.gzip) ||
      first.gzip <= 0 ||
      !Number.isSafeInteger(first.brotli) ||
      first.brotli <= 0
    )
      throw Error('Invalid packed size reference for ' + key)
    if (
      !base?.entries[key] &&
      (first.gzip !== bytes.gzip || first.brotli !== bytes.brotli)
    )
      issue(
        'first-packed-measurement',
        key,
        `First ${key} row must equal measured gzip ${bytes.gzip} and Brotli ${bytes.brotli}`
      )
    if (
      bytes.probe !== first.probe ||
      (base?.entries[key] && bytes.probe !== base.entries[key].probe)
    )
      issue('packed-export-probe', key, `${key} was ${first.probe}, now ${bytes.probe}`)
    for (const ref of new Set(
      [first.gzip, base?.entries[key]?.gzip].filter(
        (gzip): gzip is number => gzip !== undefined
      )
    )) {
      const ceiling = ref + Math.max(48, Math.ceil(ref / 10))
      if (bytes.gzip > ceiling)
        issue(
          'packed-entry-ceiling',
          key,
          `${key} is ${bytes.gzip} B gzip, ceiling ${ceiling} B`
        )
    }
  }
  for (const key of new Set([
    ...Object.keys(reference.entries),
    ...Object.keys(base?.entries ?? {}),
  ]))
    if (!Object.hasOwn(measured.entries, key))
      issue('stale-packed-entry', key, 'Missing packed export ' + key)
  for (const [key, bytes] of Object.entries(measured.marginal)) {
    const band = bands[key]
    if (!Object.hasOwn(bandLimits, band)) {
      issue('missing-size-band', key, 'Expected a family band for ' + key, bandFile)
      continue
    }
    const reviewed = policy?.candidate.families[key]
    if (reviewed) {
      if (reviewed.band !== band) throw Error('Unexpected family band for ' + key)
      if (!Number.isSafeInteger(bytes) || bytes < 0)
        throw Error('Invalid family size for ' + key)
      if (!policy?.base && bytes !== reviewed.measured)
        throw Error(`First ${key} family budget must match measured ${bytes} B`)
      if (bytes > reviewed.ceiling)
        issue(
          'family-size-ceiling',
          key,
          `${key} adds ${bytes} B gzip, ceiling ${reviewed.ceiling} B`,
          bandFile
        )
      continue
    }
    const limit = bandLimits[band as keyof typeof bandLimits]
    if (bytes > limit)
      issue(
        'family-size-band',
        `${key} ${band} ${bytes} B`,
        `${key} adds ${bytes} B gzip to styled View, exceeding the ${band} band (${limit} B)`,
        bandFile
      )
  }
  for (const key of Object.keys(policy?.candidate.families ?? {}))
    if (!Object.hasOwn(measured.marginal, key))
      throw Error('Missing reviewed family measurement for ' + key)
  for (const key of Object.keys(bands))
    if (!Object.hasOwn(measured.marginal, key))
      issue('stale-size-band', key, 'No public UI family ' + key, bandFile)
  const failures = violations.filter(
    (v) => v.rule !== 'family-size-band' && v.rule !== 'default-entry-leak'
  )
  if (failures.length)
    throw Error(failures.map((v) => `[${v.rule}] ${v.message ?? v.snippet}`).join('\n'))
  return {
    violations,
    notes: [
      `${Object.keys(measured.entries).length} packed entries and named imports, ${Object.keys(measured.marginal).length} measured family bands on Node ${measured.node} (zlib ${measured.zlib}).`,
    ],
  }
}

export default {
  name: 'web-entries',
  description:
    'Measure every packed public web entry and named export, its retained dependencies and family cost.',
  async run() {
    const reference = JSON.parse(readFileSync(entryFile, 'utf8'))
    const bands = JSON.parse(readFileSync(bandFile, 'utf8'))
    const policy = readWebBudgets()
    const base = readBaseBudget(entryFile) as References | undefined
    return checkEntries(
      measureEntries(process.cwd()),
      packedReferences(reference, policy?.candidate),
      bands,
      base && packedReferences(base, policy?.base),
      policy
    )
  },
} satisfies Gate
