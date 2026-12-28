import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const roles = [
  'button',
  'checkbox',
  'switch',
  'radio',
  'tab',
  'combobox',
  'slider',
  'text',
] as const
export type Role = (typeof roles)[number]
export type Target = { role: Role; name: string; heading?: true }
type Step = { target: Target } & (
  | { act: 'activate' }
  | { expect: 'visible' | 'busy' }
  | { expect: 'checked' | 'selected'; value: boolean }
  | { expect: 'before'; other: Target }
)
export type Scenario = { id: string; fixture: string; steps: Step[] }

const families = [
  'button',
  'checkbox',
  'dialog',
  'list-item',
  'radio-group',
  'select',
  'slider',
  'switch',
  'tabs',
  'toast',
]

function keys(value: object, expected: string[]) {
  assert.deepEqual(
    Object.keys(value).sort(),
    expected.sort(),
    'unexpected scenario fields'
  )
}

function validateTarget(target: Target) {
  keys(target, target.heading ? ['role', 'name', 'heading'] : ['role', 'name'])
  if (target.heading) {
    assert.equal(target.role, 'text')
    assert.equal(target.heading, true)
  }
  assert(roles.includes(target.role), 'unknown role')
  assert.equal(typeof target.name, 'string')
  assert(
    target.name.trim() && target.name === target.name.trim(),
    'invalid accessible name'
  )
}

export function readScenarios(directory: string): Scenario[] {
  const files = [...readdirSync(directory)]
    .filter((file) => file.endsWith('.json'))
    .sort()
  assert.deepEqual(
    files,
    families.map((f) => f + '.json'),
    'required family roster'
  )
  return files.map((file) => {
    const s: Scenario = JSON.parse(readFileSync(join(directory, file), 'utf8'))
    keys(s, ['id', 'fixture', 'steps'])
    const family = file.slice(0, -5)
    assert(
      s.id.startsWith(family + '.') && /^[a-z-]+\.[a-z-]+$/.test(s.id),
      'invalid scenario id'
    )
    assert.equal(
      s.fixture,
      'NativeCrossPlatform' +
        family
          .split('-')
          .map((part) => part[0].toUpperCase() + part.slice(1))
          .join(''),
      'invalid fixture name'
    )
    assert(Array.isArray(s.steps) && s.steps.length, 'empty scenario')
    for (const step of s.steps) {
      validateTarget(step.target)
      if ('act' in step) {
        keys(step, ['act', 'target'])
        assert.equal(step.act, 'activate', 'unknown action')
      } else {
        assert(
          ['visible', 'busy', 'checked', 'selected', 'before'].includes(step.expect),
          'unknown expectation'
        )
        const extra =
          step.expect === 'before'
            ? ['other']
            : step.expect === 'checked' || step.expect === 'selected'
              ? ['value']
              : []
        keys(step, ['expect', 'target', ...extra])
        if (step.expect === 'before') validateTarget(step.other)
        if ('value' in step) assert.equal(typeof step.value, 'boolean')
      }
    }
    return s
  })
}

export interface Observed {
  visible: boolean
  checked?: boolean
  selected?: boolean
  busy?: boolean
  disabled?: boolean
}

export async function runScenario(
  scenario: Scenario,
  observe: (target: Target) => Promise<Observed>,
  activate: (target: Target) => Promise<void>,
  before: (first: Target, second: Target) => Promise<boolean>
) {
  for (const step of scenario.steps) {
    const data = await observe(step.target)
    const message = scenario.id + ' ' + JSON.stringify(step)
    assert(data.visible, message)
    if ('act' in step) {
      assert(!data.disabled, message)
      await activate(step.target)
    } else if (step.expect === 'before') {
      assert(
        (await observe(step.other)).visible && (await before(step.target, step.other)),
        message
      )
    } else if (step.expect === 'busy') {
      assert(data.busy === true && data.disabled === true, message)
    } else if ('value' in step) {
      assert.equal(data[step.expect], step.value, message)
    }
  }
}
