import { expect, expectTypeOf, test } from 'bun:test'
import { createElement } from 'react'
import {
  FocusGuards,
  Root,
  useFocusGuards,
} from '@thestralui/ui/behaviors/focus/FocusGuard.native'
import type { FocusGuards as WebGuards } from '@thestralui/ui/behaviors/focus/FocusGuard'

test('the native guard and its alias return the supplied child', () => {
  const child = createElement('span')
  expect(Root).toBe(FocusGuards)
  expect(useFocusGuards).toBeFunction()
  expect(FocusGuards({ children: child, id: 'extra' })).toBe(child)
  expect(FocusGuards({})).toBeUndefined()
})

test('both guards reject symbols as children', () => {
  expectTypeOf<symbol>().not.toExtend<Parameters<typeof WebGuards>[0]['children']>()
  expectTypeOf<symbol>().not.toExtend<Parameters<typeof FocusGuards>[0]['children']>()
})
