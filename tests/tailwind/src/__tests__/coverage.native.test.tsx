import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import type { FrontendClassPlanEntry } from '@thestralui/contracts/styling/syntax'
import { createThestralUI, getConfig } from 'thestralui/styling'
import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import { createNativeCoverageCheck } from '../../scripts/native-coverage'
import { resolveTailwindCandidate } from '@thestralui/tailwind/candidate'
import * as composer from '@thestralui/tailwind/composedResolver'
import { Text, View } from 'thestralui/tailwind'
import { splitTailwindStyles, styleOf } from './utils'

beforeAll(() => {
  createThestralUI(getDefaultThestralUIConfig('native'))
})

afterEach(() => {
  vi.restoreAllMocks()
})

test('the audit checks all native composition families through their host styles', () => {
  const config = getConfig()
  const check = createNativeCoverageCheck(config)
  const cases = [
    [
      View,
      'from-[red]',
      'bg-linear-to-r from-[red] to-[blue]',
      'experimental_backgroundImage',
    ],
    [View, 'ring-[red]', 'ring-2 ring-[red]', 'boxShadow'],
    [View, 'brightness-105', 'brightness-105', 'filter'],
    [View, 'rotate-x-45', 'rotate-x-45', 'transform'],
    [Text, 'text-shadow-xs', 'text-shadow-xs text-shadow-[red]', 'textShadowRadius'],
    [Text, 'leading-4', 'text-xs leading-4', 'lineHeight'],
  ] as const
  for (const [component, candidate, className, property] of cases) {
    const entries: FrontendClassPlanEntry[] = []
    expect(
      resolveTailwindCandidate(candidate, config, (entry) => entries.push(entry))
    ).toBe(false)
    const result = check(candidate, entries)
    expect(result.raw.length, candidate).toBeGreaterThan(0)
    expect(result.invalid, candidate).toBeUndefined()
    const split = splitTailwindStyles(component, { className })
    const style = styleOf(split)
    expect(style[property], className).toBeDefined()
    for (const key of [...Object.keys(style), ...Object.keys(split.viewProps)]) {
      expect(key.startsWith('__'), key).toBe(false)
    }
  }
})

test('unknown host properties, unread parts and unsafe composed output stay visible', () => {
  const check = createNativeCoverageCheck(getConfig())
  for (const key of ['unregisteredProperty', '__ringTypo', '__proto__', 'constructor']) {
    expect(check('opacity-50', [[key, 1]]).invalid).toBe(key)
  }
  const compose = composer.composedResolver
  const spy = vi.spyOn(composer, 'composedResolver').mockImplementation((parts) => ({
    ...compose(parts),
    unregisteredProperty: 1,
  }))
  expect(check('ring-2', [['__ring', '2px']]).invalid).toBe('unregisteredProperty')
  spy.mockImplementation((parts) =>
    parts.__ring && parts.__gradientDirection
      ? { ...compose(parts), escapedComposition: 1 }
      : compose(parts)
  )
  expect(check('ring-2', [['__ring', '2px']]).invalid).toBe('escapedComposition')
})
