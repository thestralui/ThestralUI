import { createHash } from 'node:crypto'
import { link, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, posix } from 'node:path'

const lastExpiry = '2027-03-01'

export interface Violation {
  path: string
  rule: string
  snippet: string
  line?: number
  message?: string
}

export interface BaselineEntry {
  fingerprint: string
  path: string
  rule: string
  owner: string
  reason: string
  expires: string
  'retire-by'?: string
  count?: number
}

export interface Baseline {
  entries: BaselineEntry[]
  'retire-by'?: string
}

const utcToday = () => new Date().toISOString().slice(0, 10)
const hasText = (value: unknown): value is string =>
  typeof value === 'string' && !!value.trim()

function checkSite(path: unknown, rule: unknown) {
  if (
    !hasText(path) ||
    /^(?:\/|[a-z]:)|\\|\/$/i.test(path) ||
    path === '.' ||
    path === '..' ||
    path.startsWith('../') ||
    posix.normalize(path) !== path
  ) {
    throw Error(`Expected a repository-relative path, got ${path}`)
  }
  if (!hasText(rule)) throw Error(`${path}: missing rule`)
}

function siteKey(violation: Violation) {
  checkSite(violation.path, violation.rule)
  if (!hasText(violation.snippet)) throw Error(`${violation.path}: missing snippet`)
  const text = violation.snippet.trim().replace(/\r\n?/g, '\n')
  // Quoted text and regex literals can carry significant whitespace.
  const normalized = /['"`/]/.test(text) ? text : text.replace(/\s+/g, ' ')
  return JSON.stringify([violation.path, violation.rule, normalized])
}

const hash = (key: string, occurrence: number) =>
  createHash('sha256').update(`${key}#${occurrence}`).digest('hex')

export function fingerprint(violation: Violation, occurrence: number) {
  if (!Number.isSafeInteger(occurrence) || occurrence < 1)
    throw Error('Occurrence must start at 1')
  return hash(siteKey(violation), occurrence)
}

function checkDate(
  value: unknown,
  field: string,
  limit: string
): asserts value is string {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    !Number.isFinite(Date.parse(value)) ||
    new Date(value).toISOString().slice(0, 10) !== value
  ) {
    throw Error(`${field}: expected a real YYYY-MM-DD date`)
  }
  if (value > limit) throw Error(`${field}: ${value} exceeds retirement date ${limit}`)
}

function checkReview(owner: unknown, reason: unknown, expires: unknown, limit: string) {
  if (owner !== 'thestral-ui') throw Error('Exception owner must be thestral-ui')
  if (!hasText(reason)) throw Error('Exception requires a reason')
  checkDate(expires, 'expires', limit)
}

function checkObject(
  value: unknown,
  keys: string[]
): asserts value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw Error('Expected a baseline object')
  const extra = Object.keys(value).find((key) => !keys.includes(key))
  if (extra) throw Error(`Unknown baseline field ${extra}`)
}

export function validateBaseline(value: unknown): asserts value is Baseline {
  checkObject(value, ['entries', 'retire-by'])
  const retire = value['retire-by'] === undefined ? lastExpiry : value['retire-by']
  checkDate(retire, 'retire-by', lastExpiry)
  if (!Array.isArray(value.entries)) throw Error('Baseline must contain an entries array')
  const ids = new Set<string>()
  for (const entry of value.entries) {
    checkObject(entry, [
      'fingerprint',
      'path',
      'rule',
      'owner',
      'reason',
      'expires',
      'retire-by',
      'count',
    ])
    checkSite(entry.path, entry.rule)
    if (
      typeof entry.fingerprint !== 'string' ||
      !/^[a-f0-9]{64}$/.test(entry.fingerprint)
    ) {
      throw Error(`${entry.path}: expected a lowercase SHA-256 fingerprint`)
    }
    if (ids.has(entry.fingerprint))
      throw Error(`${entry.path}: duplicate fingerprint ${entry.fingerprint}`)
    ids.add(entry.fingerprint)
    const limit = entry['retire-by'] === undefined ? retire : entry['retire-by']
    checkDate(limit, 'retire-by', retire)
    checkReview(entry.owner, entry.reason, entry.expires, limit)
    if (
      entry.count !== undefined &&
      (typeof entry.count !== 'number' ||
        !Number.isSafeInteger(entry.count) ||
        entry.count < 1)
    ) {
      throw Error(`${entry.path}: count must be a positive safe integer`)
    }
  }
}

export function compare(violations: Violation[], baseline: Baseline, today = utcToday()) {
  validateBaseline(baseline)
  const rows = new Map(
    baseline.entries.map((entry) => [entry.fingerprint, { entry, used: 0 }])
  )
  const groups = new Map<
    string,
    { occurrence: number; row?: { entry: BaselineEntry; used: number } }
  >()
  const unlisted: (Violation & { fingerprint: string })[] = []
  for (const violation of violations) {
    const key = siteKey(violation)
    const group = groups.get(key) ?? { occurrence: 0 }
    groups.set(key, group)
    const id = hash(key, ++group.occurrence)
    const row = rows.get(id)
    // A new anchor starts its own allowance. Any unused part of the prior row is surplus.
    if (row && row.entry.path === violation.path && row.entry.rule === violation.rule)
      group.row = row
    if (group.row && group.row.used < (group.row.entry.count ?? 1)) group.row.used++
    else unlisted.push({ ...violation, fingerprint: id })
  }
  const stale: BaselineEntry[] = []
  const surplus: BaselineEntry[] = []
  for (const { entry, used } of rows.values()) {
    if (!used) stale.push(entry)
    else if (used < (entry.count ?? 1)) surplus.push(entry)
  }
  return {
    new: unlisted,
    expired: baseline.entries.filter((e) => e.expires <= today),
    stale,
    surplus,
  }
}

function baselinePath(name: string, root: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) throw Error(`Invalid gate name: ${name}`)
  return join(root, 'repo/ci/baselines', name + '.json')
}

export async function loadBaseline(
  name: string,
  root = process.cwd()
): Promise<Baseline> {
  const file = baselinePath(name, root)
  let contents: string
  try {
    contents = await readFile(file, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { entries: [] }
    throw error
  }
  try {
    const baseline: unknown = JSON.parse(contents)
    validateBaseline(baseline)
    return baseline
  } catch (error) {
    throw Error(`${file}: ${error instanceof Error ? error.message : error}`, {
      cause: error,
    })
  }
}

export function assertLocalBaselineWrite() {
  if ('CI' in process.env || 'GITHUB_ACTIONS' in process.env)
    throw Error('Baseline writes are disabled in CI')
}

export async function writeBaseline(
  name: string,
  violations: Violation[],
  reason: string,
  expires: string,
  root = process.cwd()
) {
  assertLocalBaselineWrite()
  checkReview('thestral-ui', reason, expires, lastExpiry)
  if (expires <= utcToday()) throw Error('Baseline expiry must be in the future')
  const entries = compare(violations, { entries: [] }).new.map(
    ({ fingerprint, path, rule }) => ({
      fingerprint,
      path,
      rule,
      owner: 'thestral-ui',
      reason,
      expires,
    })
  )
  const file = baselinePath(name, root)
  await mkdir(dirname(file), { recursive: true })
  const temp = await mkdtemp(join(dirname(file), '.baseline-'))
  try {
    const staged = join(temp, 'baseline.json')
    await writeFile(staged, JSON.stringify({ entries }, null, 2) + '\n')
    // Publish a complete file and preserve an existing review, even with concurrent writers.
    await link(staged, file)
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
}
