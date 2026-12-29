/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { createEventTarget, describeWithPointerEvent } from '../../__tests__/domEvents'

import {
  getActiveModality,
  getModality,
  testOnly_resetActiveModality,
} from '../../../../../input/modality/index'

describeWithPointerEvent('modules/modality', (hasPointerEvent) => {
  const pointers = hasPointerEvent
    ? (['mouse', 'pen', 'touch'] as const)
    : (['mouse', 'touch'] as const)
  let rootNode: HTMLDivElement

  beforeEach(() => {
    rootNode = document.createElement('div')
    document.body.appendChild(rootNode)
  })

  afterEach(() => {
    document.body.removeChild(rootNode)
    testOnly_resetActiveModality()
  })

  describe('getModality', () => {
    test.each(pointers)('reflects currently-in-use modality (%s)', (pointerType) => {
      const target = createEventTarget(rootNode)
      expect(getModality()).toBe('keyboard')
      target.pointerdown({ pointerType })
      expect(getModality()).toBe(pointerType)
      target.pointerup({ pointerType })
      target.keydown()
      expect(getModality()).toBe('keyboard')
      if (pointerType !== 'touch') {
        target.pointermove({ pointerType })
        expect(getModality()).toBe(pointerType)
        target.keydown()
        expect(getModality()).toBe('keyboard')
      }
    })
  })

  describe('getActiveModality', () => {
    test.each(pointers)('reflects last actively used modality (%s)', (pointerType) => {
      const target = createEventTarget(rootNode)
      expect(getActiveModality()).toBe('keyboard')
      target.pointerdown({ pointerType })
      expect(getActiveModality()).toBe(pointerType)
      target.pointerup({ pointerType })
      target.keydown()
      if (pointerType !== 'touch') {
        target.pointermove({ pointerType })
        expect(getActiveModality()).toBe('keyboard')
      }
    })
  })
})
