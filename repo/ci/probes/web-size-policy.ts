import { existsSync, readFileSync } from 'node:fs'
import {
  baselinePath,
  type DefaultAppReference,
} from '../../../tests/perf/web/check-default-app.mjs'
import { readBaseBudget } from './web-budget-base'

const policyFile = 'repo/ci/web-budgets.json'
const metrics = ['libraryGzip', 'coldGzip'] as const
type Budget = { before: number; measured: number; ceiling: number; reason: string }
type InventoryChange = { added: string[]; removed: string[] }
export type PackedEntry = { gzip: number; brotli: number; probe?: string }
export type WebBudgets = {
  owner: string
  decision: string
  starter: Record<(typeof metrics)[number], Budget>
  families: Record<string, Budget & { band: string }>
  entries?: Record<string, PackedEntry>
  inventory: { js: InventoryChange; styledView: InventoryChange }
}

function validateRow(key: string, row: Budget, previous?: Budget) {
  if (
    !row?.reason?.trim() ||
    ![row.before, row.measured, row.ceiling].every(
      (value) => Number.isSafeInteger(value) && value > 0
    ) ||
    row.ceiling < row.measured ||
    row.ceiling > Math.floor((row.measured * 105) / 100)
  )
    throw Error(`Invalid reviewed gzip budget for ${key}`)
  if (previous && row.ceiling > previous.ceiling)
    throw Error(`${key} ceiling ${row.ceiling} exceeds base ${previous.ceiling}`)
}

export function validateWebBudgets(candidate: WebBudgets, base?: WebBudgets) {
  if (!candidate.owner?.trim() || !candidate.decision?.trim())
    throw Error('Missing owner or decision for web budgets')
  for (const key of metrics) {
    const row = candidate.starter[key]
    validateRow(key, row, base?.starter[key])
    // The transfer and build gates require the first ceiling to be exact.
    if (!base && row.measured !== row.ceiling)
      throw Error(`First ${key} ceiling must equal its recorded measurement`)
  }
  if (!base && Object.keys(candidate.families).length !== 23)
    throw Error('Expected the 23 reviewed family budgets')
  for (const key of Object.keys(base?.families ?? {}))
    if (!Object.hasOwn(candidate.families, key))
      throw Error(`Removed reviewed family budget for ${key}`)
  for (const [key, row] of Object.entries(candidate.families)) {
    // New families always start under the ordinary size-band rules.
    if (base && !Object.hasOwn(base.families, key))
      throw Error(`No reviewed family budget for ${key}`)
    validateRow(key, row, base?.families[key])
    if (!row.band || (base && row.band !== base.families[key].band))
      throw Error(`Changed reviewed band for ${key}`)
  }
  for (const [key, previous] of Object.entries(base?.entries ?? {})) {
    const entry = candidate.entries?.[key]
    if (!entry) throw Error('Removed packed entry budget for ' + key)
    if (entry.gzip > previous.gzip || entry.brotli > previous.brotli)
      throw Error('Increased packed entry budget for ' + key)
    if (entry.probe !== previous.probe)
      throw Error('Changed packed export type for ' + key)
  }
}

export function readWebBudgets() {
  const base = readBaseBudget(policyFile) as WebBudgets | undefined
  if (!existsSync(policyFile)) {
    if (base) throw Error('Removed reviewed web budgets')
    return undefined
  }
  const candidate: WebBudgets = JSON.parse(readFileSync(policyFile, 'utf8'))
  validateWebBudgets(candidate, base)
  return { candidate, base }
}

// Apply the reviewed change to the old basket's exact inventory. CSS, compiler
// pins and every unlisted input remain subject to the original checks.
function updateInputs(inputs: string[], change: InventoryChange) {
  const result = new Set(inputs)
  for (const name of change.removed)
    if (!result.delete(name)) throw Error('Unknown input removal ' + name)
  for (const name of change.added) {
    if (result.has(name)) throw Error('Duplicate input ' + name)
    result.add(name)
  }
  return [...result].sort()
}

function starterReference(reference: DefaultAppReference, policy: WebBudgets) {
  return {
    ...reference,
    libraryGzip: policy.starter.libraryGzip.ceiling,
    coldGzip: policy.starter.coldGzip.ceiling,
    inputs: {
      ...reference.inputs,
      'app.js': updateInputs(reference.inputs['app.js'], policy.inventory.js),
    },
    styledViewInputs: updateInputs(
      reference.styledViewInputs,
      policy.inventory.styledView
    ),
  }
}

export function readStarterBudgets() {
  const candidate: DefaultAppReference = JSON.parse(readFileSync(baselinePath, 'utf8'))
  const base = readBaseBudget(baselinePath) as DefaultAppReference | undefined
  const policy = readWebBudgets()
  if (!policy) return { candidate, base, mode: 'legacy' as const }
  if (policy.base && !base) throw Error('Missing predecessor starter inventory')
  const reviewed = starterReference(candidate, policy.candidate)
  // The first reviewed basket must match the build byte for byte. Thereafter
  // enforce both the candidate and predecessor, including in the HTTP probe.
  return {
    candidate: reviewed,
    base: base && policy.base ? starterReference(base, policy.base) : undefined,
    mode: 'reviewed' as const,
  }
}
