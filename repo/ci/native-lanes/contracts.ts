import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseAllDocuments } from 'yaml'
import { readScenarios } from '../../../tests/support/scenarios/contract'

export const testApp = 'apps/harness'
export const devices = ['ios', 'standard', 'low-end'] as const
export const journeys = [
  'workspace-light',
  'appearance-light',
  'appearance-dark',
] as const

export function checkFlow(source: string, appId: string, ids: ReadonlySet<string>) {
  const docs = parseAllDocuments(source)
  const errors = docs.flatMap((doc) => doc.errors)
  if (errors.length) throw errors[0]
  const [header, steps] = docs.map((doc) => doc.toJS())
  assert(
    docs.length === 2 && Array.isArray(steps) && steps.length,
    'Expected Maestro header and steps'
  )
  const findings: string[] = []
  if (header?.appId !== appId) findings.push('Incorrect appId ' + header?.appId)
  function visit(value: unknown) {
    if (!value || typeof value !== 'object') return
    for (const [key, child] of Object.entries(value)) {
      if (key === 'id' && typeof child === 'string' && !ids.has(child)) {
        findings.push('Unknown testID ' + child)
      }
      visit(child)
    }
  }
  visit(steps)
  return findings
}

export function requireProfileOwner(policy: string, file: string) {
  let owners: string[] = []
  for (const line of policy.split('\n')) {
    const [pattern, ...names] = line.split('#')[0].trim().split(/\s+/)
    if (!pattern) continue
    const anchored = pattern.includes('/')
    const match =
      (anchored ? '' : '**/') + pattern.replace(/^\//, '').replace(/\/$/, '/**')
    if (
      new Bun.Glob(match).match(file) ||
      (!anchored && new Bun.Glob(pattern).match(file))
    )
      owners = names
  }
  assert.deepEqual(
    owners,
    ['@thestralui/maintainers'],
    file + ' requires the ThestralUI profile owner'
  )
}

type Assertion = { title: string; status: string }
export function requireExecuted(expected: string[], assertions: Assertion[]) {
  assert(
    expected.length > 0 && new Set(expected).size === expected.length,
    'Empty or duplicate roster'
  )
  for (const result of assertions) assert.equal(result.status, 'passed', result.title)
  assert.deepEqual(
    assertions.map((result) => result.title).sort(),
    [...expected].sort(),
    'Executed roster mismatch'
  )
}

export function readRoster(root: string) {
  const expected: string[] = JSON.parse(
    readFileSync(join(root, 'tests/e2e/native/roster.json'), 'utf8')
  )
  const scenarios = readScenarios(join(root, 'tests/support/scenarios'))
  assert.deepEqual(
    scenarios.map((scenario) => scenario.id).sort(),
    [...expected].sort(),
    'Registered scenarios differ from the Detox roster'
  )
  return expected
}

function suiteReport(path: string, file: string) {
  const report = JSON.parse(readFileSync(path, 'utf8'))
  assert.equal(report.success, true, path + ' did not pass')
  const suites = report.testResults.filter((suite: { name: string }) =>
    suite.name.endsWith('/' + file)
  )
  assert.equal(suites.length, 1, path + ' missing or duplicate suite ' + file)
  return suites[0].assertionResults as Assertion[]
}
export function verifyParity(root: string, evidence: string) {
  const expected = readRoster(root)
  for (const profile of devices) {
    const dir = join(evidence, profile)
    const hardware = JSON.parse(readFileSync(join(dir, 'device.json'), 'utf8'))
    if (profile === 'ios') {
      assert.equal(
        hardware.device?.deviceTypeIdentifier,
        'com.apple.CoreSimulator.SimDeviceType.iPhone-17'
      )
      assert.match(hardware.device.name, /^thestralui-/)
    } else {
      assert.equal(hardware.id, profile, 'Evidence came from another Android profile')
      assert.match(hardware.name, new RegExp('^thestralui-' + profile + '-'))
    }
    requireExecuted(
      expected,
      suiteReport(
        join(dir, 'detox.json'),
        'NativeCrossPlatformScenarios.native-cross-platform.ts'
      )
    )
    for (const journey of journeys) {
      requireExecuted(
        [journey],
        suiteReport(
          join(dir, journey + '.json'),
          'NativeCrossPlatformAppearance.native-cross-platform.ts'
        )
      )
    }
  }
}
if (import.meta.main) {
  const [evidence] = process.argv.slice(2)
  assert(evidence, 'Supply the directory containing all three native profiles')
  verifyParity(process.cwd(), evidence)
  console.log('Passed every registered scenario and journey on all three devices')
}
