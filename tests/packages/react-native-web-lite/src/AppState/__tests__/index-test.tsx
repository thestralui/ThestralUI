/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { describe, expect, test } from 'vitest'
import { AppState as WebAppState } from '@thestralui/web/react-native-compat/AppState/index'

// Require the upstream subscription contract only for change events.
// Invalid events must still throw in the implementation itself.
function subscribe(type: 'change', handler: () => void): { remove(): void }
function subscribe(type: string, handler: () => void): unknown
function subscribe(type: string, handler: () => void) {
  const subscription: unknown = WebAppState.addEventListener(type, handler)
  if (
    type === 'change' &&
    (!subscription ||
      typeof subscription !== 'object' ||
      !('remove' in subscription) ||
      typeof subscription.remove !== 'function')
  ) {
    throw new TypeError('AppState did not return a removable subscription')
  }
  return subscription
}

const AppState = { addEventListener: subscribe }

describe('apis/AppState', () => {
  const handler = () => {}

  describe('addEventListener', () => {
    test('throws if the provided "eventType" is not supported', () => {
      expect(() => AppState.addEventListener('foo', handler)).toThrow()
      expect(() => AppState.addEventListener('change', handler).remove()).not.toThrow()
    })

    test('returns remove subscription', () => {
      const subscription = AppState.addEventListener('change', handler)
      expect(() => subscription.remove()).not.toThrow()
    })
  })
})
