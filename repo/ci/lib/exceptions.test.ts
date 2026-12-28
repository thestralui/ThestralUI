import { expect, test } from 'bun:test'
import { compare, fingerprint, validateBaseline, type BaselineEntry } from './exceptions'

const finding = { path: 'code/button.ts', rule: 'style/radius', snippet: 'radius: 12' }
const today = '2026-12-01'
const entry: BaselineEntry = {
  fingerprint: fingerprint(finding, 1),
  path: finding.path,
  rule: finding.rule,
  owner: 'thestral-ui',
  reason: 'The legacy button still renders with a fixed radius.',
  expires: '2027-03-01',
}

test('fingerprints survive line moves and formatting, and distinguish sites and occurrences', () => {
  const moved = { ...finding, line: 50, snippet: '  radius:\n   12 ' }
  expect(fingerprint(moved, 1)).toBe(entry.fingerprint)
  for (const change of [
    { path: 'code/menu.ts' },
    { rule: 'size' },
    { snippet: 'radius: 8' },
  ]) {
    expect(fingerprint({ ...finding, ...change }, 1)).not.toBe(entry.fingerprint)
  }
  expect(fingerprint(finding, 2)).not.toBe(entry.fingerprint)
  expect(entry.fingerprint).toMatch(/^[a-f0-9]{64}$/)
})

test('an exception for a literal cannot suppress a different literal value', () => {
  const literal = (snippet: string) => fingerprint({ ...finding, snippet }, 1)
  expect(literal("content: 'a b'")).not.toBe(literal("content: 'a  b'"))
  expect(literal('test(/a b/)')).not.toBe(literal('test(/a  b/)'))
})

test('S-18 reports unreviewed, stale and expired rows independently at UTC expiry', () => {
  const changed = { ...finding, snippet: 'radius: 16' }
  const baseline = { entries: [entry] }
  expect(compare([finding], baseline, today)).toEqual({
    new: [],
    stale: [],
    expired: [],
    surplus: [],
  })
  const diff = compare([changed], baseline, entry.expires)
  expect(diff.new).toEqual([{ ...changed, fingerprint: fingerprint(changed, 1) }])
  expect(diff.expired).toEqual([entry])
  expect(diff.stale).toEqual([entry])
  expect(
    compare([finding], { entries: [{ ...entry, path: 'code/other.ts' }] }, today).new
  ).toHaveLength(1)
})

test('S-22 consumes counted and individual allowances across interleaved findings', () => {
  const other = { ...finding, path: 'code/menu.ts' }
  const counted = { ...entry, count: 2 }
  const third = { ...entry, fingerprint: fingerprint(finding, 3) }
  const baseline = { entries: [counted, third] }
  const diff = compare([finding, other, finding, finding, finding], baseline, today)
  expect(diff.new.map((v) => v.fingerprint)).toEqual([
    fingerprint(other, 1),
    fingerprint(finding, 4),
  ])
  expect(diff.stale).toEqual([])
  expect(diff.surplus).toEqual([])
  const reduced = compare([finding], baseline, today)
  expect(reduced.surplus).toEqual([counted])
  expect(reduced.stale).toEqual([third])
  const overlap = compare(
    [finding, finding],
    { entries: [counted, { ...entry, fingerprint: fingerprint(finding, 2) }] },
    today
  )
  expect(overlap.surplus).toEqual([counted])
})

test('rejects malformed, duplicate and over-retirement exceptions', () => {
  for (const fields of [
    { owner: '' },
    { reason: '   ' },
    { expires: '2027-02-29' },
    { expires: null },
    { expires: '2027-03-02' },
    { 'retire-by': '2027-02-01' },
    { 'retire-by': '2027-03-02' },
    { path: '../button.ts' },
    { rule: ' ' },
    { fingerprint: 'short' },
    { count: 0 },
    { count: 1.5 },
  ]) {
    expect(() => validateBaseline({ entries: [{ ...entry, ...fields }] })).toThrow()
  }
  expect(() => validateBaseline({ entries: [entry, entry] })).toThrow(/duplicate/i)
  expect(() => validateBaseline({ 'retire-by': '2027-02-01', entries: [entry] })).toThrow(
    /retire/i
  )
  expect(() => validateBaseline({ entries: [null] })).toThrow()
  expect(() => validateBaseline({})).toThrow()
})
