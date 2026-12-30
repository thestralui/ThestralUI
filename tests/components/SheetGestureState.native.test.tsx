import './configure'
import { getGestures } from '@thestralui/ui/runtime/runtime'
import { getGestureHandler } from 'thestralui/native'
import Module from 'node:module'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  getGestureHandlerState,
  isGestureHandlerEnabled,
} from '@thestralui/ui/components/overlays/sheet/gesture-state'

function resetGlobals() {
  delete getGestures().sheet
  delete getGestures().freeze
}

function setPressGestureHandlerEnabled(enabled: boolean) {
  getGestureHandler().set({
    enabled,
    Gesture: null,
    GestureDetector: null,
    ScrollView: null,
    RootView: null,
  })
}

beforeEach(() => {
  resetGlobals()
  setPressGestureHandlerEnabled(false)
})

afterEach(() => {
  resetGlobals()
  setPressGestureHandlerEnabled(false)
})

describe('Sheet gesture state', () => {
  test('reads sheet RNGH state independently from pressEvents state', () => {
    const sheetState = {
      enabled: true,
      Gesture: { Pan: () => null },
      GestureDetector: () => null,
      ScrollView: {},
      RootView: {},
    }

    getGestures().sheet = sheetState

    expect(getGestureHandler().isEnabled).toBe(false)
    expect(isGestureHandlerEnabled()).toBe(true)
    expect(getGestureHandlerState()).toBe(sheetState)
  })

  test('native setup keeps the sheet scroll view on rngh 2, which has no LegacyScrollView', async () => {
    vi.resetModules()
    resetGlobals()

    const fakeRngh = {
      Gesture: { Pan: () => null },
      GestureDetector: () => null,
      ScrollView: {},
      GestureHandlerRootView: {},
    }

    const originalRequire = Module.prototype.require
    Module.prototype.require = function (id: string) {
      if (id === 'react-native-gesture-handler') {
        return fakeRngh
      }
      return originalRequire.apply(this, arguments as any)
    }

    try {
      const { setupGestureHandler: setupNativeGestureHandler } =
        await import('thestralui/gesture-handler')

      setupNativeGestureHandler({ pressEvents: false, sheet: true })

      expect(getGestureHandlerState().ScrollView).toBe(fakeRngh.ScrollView)
    } finally {
      Module.prototype.require = originalRequire
    }
  })

  test('native setup sheet option works independently from pressEvents', async () => {
    vi.resetModules()
    resetGlobals()
    setPressGestureHandlerEnabled(false)

    const fakeRngh = {
      Gesture: { Pan: () => null },
      GestureDetector: () => null,
      ScrollView: {},
      LegacyScrollView: {},
      GestureHandlerRootView: {},
    }

    const originalRequire = Module.prototype.require
    Module.prototype.require = function (id: string) {
      if (id === 'react-native-gesture-handler') {
        return fakeRngh
      }
      return originalRequire.apply(this, arguments as any)
    }

    try {
      const { setupGestureHandler: setupNativeGestureHandler } =
        await import('thestralui/gesture-handler')

      setupNativeGestureHandler({ pressEvents: false, sheet: true })

      expect(getGestureHandler().isEnabled).toBe(false)
      expect(isGestureHandlerEnabled()).toBe(true)
      expect(getGestureHandlerState().Gesture).toBe(fakeRngh.Gesture)
      expect(getGestureHandlerState().GestureDetector).toBe(fakeRngh.GestureDetector)
      expect(getGestureHandlerState().ScrollView).toBe(fakeRngh.LegacyScrollView)
      expect(getGestureHandlerState().RootView).toBe(fakeRngh.GestureHandlerRootView)

      setupNativeGestureHandler({ pressEvents: false, sheet: false })

      expect(getGestureHandler().isEnabled).toBe(false)
      expect(isGestureHandlerEnabled()).toBe(false)
    } finally {
      Module.prototype.require = originalRequire
    }
  })
})
