/**
 * Android TV Platform Style Tests
 *
 * Verifies that platform props work correctly on Android TV.
 *
 * react-native-tvos behavior (verified):
 *   - Android TV: Platform.OS === 'android', Platform.isTV === true
 *
 * So on Android TV the android, native, tv, and androidtv modifiers apply;
 * ios, tvos, and web do not.
 */

import { createThestralUI } from 'thestralui/styling'
import type { TextStyle } from '@thestralui/ui/styling/types/native/index'
import { beforeAll, describe, expect, test, vi } from 'vitest'

// Set THESTRALUI_TARGET before importing getSplitStyles
process.env.THESTRALUI_TARGET = 'native'

// Exercise the same UI modules as the public entry.
import { getSplitStyles } from '@thestralui/ui/styling/getSplitStyles'
import { Text } from '@thestralui/ui/styling/Text'
import { View } from '@thestralui/ui/styling/View'

// Mock platform constants to simulate Android TV environment:
// - isAndroid: true (Platform.OS === 'android')
// - isTV: true (Platform.isTV === true)
// - isIos: false
vi.mock('@thestralui/native/environment/constants', async () => {
  const actual = await vi.importActual('@thestralui/native/environment/constants')
  return {
    ...actual,
    isAndroid: true,
    isIos: false,
    isTV: true,
    isWeb: false,
    isClient: true,
    currentPlatform: 'android',
  }
})

import config from '@thestralui/test-config'

beforeAll(() => {
  createThestralUI(config.getDefaultThestralUIConfig('native'))
})

function getSplitStylesFor(
  props: Record<string, any>,
  Component: { staticConfig: Parameters<typeof getSplitStyles>[1] } = View
): NonNullable<ReturnType<typeof getSplitStyles>> & { style: TextStyle | null } {
  return getSplitStyles(
    props,
    Component.staticConfig,
    {} as any,
    '',
    {
      hover: false,
      press: false,
      pressIn: false,
      focus: false,
      unmounted: true,
      disabled: false,
      focusVisible: false,
    },
    {
      isAnimated: false,
    },
    undefined,
    undefined,
    undefined,
    undefined
  )!
}

describe('Android TV - platform style props', () => {
  test('android applies on Android TV (Platform.OS === "android")', () => {
    const result = getSplitStylesFor({ backgroundColor: 'android:red' })
    expect(result.style?.backgroundColor).toBe('red')
  })

  test('native applies on Android TV (non-web platform)', () => {
    const result = getSplitStylesFor({ backgroundColor: 'native:green' })
    expect(result.style?.backgroundColor).toBe('green')
  })

  test('tv applies on Android TV (Platform.isTV === true)', () => {
    const result = getSplitStylesFor({ backgroundColor: 'tv:blue' })
    expect(result.style?.backgroundColor).toBe('blue')
  })

  test('androidtv applies on Android TV (Platform.OS === "android" && Platform.isTV === true)', () => {
    const result = getSplitStylesFor({ backgroundColor: 'androidtv:purple' })
    expect(result.style?.backgroundColor).toBe('purple')
  })

  test('ios does NOT apply on Android TV', () => {
    const result = getSplitStylesFor({ backgroundColor: 'ios:orange' })
    expect(result.style?.backgroundColor).toBeUndefined()
  })

  test('tvos does NOT apply on Android TV', () => {
    const result = getSplitStylesFor({ backgroundColor: 'tvos:pink' })
    expect(result.style?.backgroundColor).toBeUndefined()
  })

  test('web does NOT apply on Android TV', () => {
    const result = getSplitStylesFor({ backgroundColor: 'web:yellow' })
    expect(result.style?.backgroundColor).toBeUndefined()
  })

  test('androidtv overrides android on Android TV (androidtv authored after)', () => {
    const result = getSplitStylesFor({
      backgroundColor: 'android:red androidtv:purple',
    })
    // androidtv is more specific → always wins regardless of declaration order
    expect(result.style?.backgroundColor).toBe('purple')
  })

  test('androidtv overrides android on Android TV (androidtv authored first)', () => {
    const result = getSplitStylesFor({
      backgroundColor: 'androidtv:purple android:red',
    })
    // androidtv is more specific → wins even when declared first
    expect(result.style?.backgroundColor).toBe('purple')
  })

  test('tv and androidtv both apply on Android TV', () => {
    const result = getSplitStylesFor({
      marginTop: 'tv:10px',
      marginBottom: 'androidtv:20px',
    })
    expect(result.style?.marginTop).toBe(10)
    expect(result.style?.marginBottom).toBe(20)
  })

  test('platform specificity cascade: native → tv → androidtv (each overrides previous for same key, retains others)', () => {
    const result = getSplitStylesFor({
      backgroundColor: 'native:green tv:blue androidtv:purple',
      opacity: 'native:1',
      // 1337 is not a zIndex token key: bare token-scale numbers like 2
      // resolve config-first to the token value (owner-decided contract)
      zIndex: 'native:1337',
      marginTop: 'tv:8px',
    })
    // androidtv wins for backgroundColor (most specific)
    expect(result.style?.backgroundColor).toBe('purple')
    // tv-only prop marginTop is retained (not overridden by androidtv)
    expect(result.style?.marginTop).toBe(8)
    // native-only props are retained (not overridden by tv or androidtv)
    expect(result.style?.opacity).toBe(1)
    expect(result.style?.zIndex).toBe(1337)
  })

  test('platform specificity cascade is order-independent (most specific declared first, retains other props)', () => {
    const result = getSplitStylesFor({
      backgroundColor: 'androidtv:purple tv:blue native:green',
      marginTop: 'tv:8px',
      opacity: 'native:1',
      zIndex: 'native:1337',
    })
    // androidtv wins for backgroundColor even though it was declared first
    expect(result.style?.backgroundColor).toBe('purple')
    // tv-only prop marginTop is retained even though tv was not the winner for backgroundColor
    expect(result.style?.marginTop).toBe(8)
    // native-only props are retained even though native was not the winner for backgroundColor
    expect(result.style?.opacity).toBe(1)
    expect(result.style?.zIndex).toBe(1337)
  })
})

test('Android text preserves exact system weight through measurement and keeps a named family', () => {
  expect(
    getSplitStylesFor({ fontFamily: 'sans-serif', fontWeight: '600' }, Text).style
  ).toMatchObject({ fontWeight: 600 })
  expect(
    getSplitStylesFor({ fontFamily: 'sans-serif', fontWeight: '600' }, Text).style
      ?.fontFamily
  ).toBeUndefined()
  expect(
    getSplitStylesFor({ fontFamily: 'sans-serif', fontWeight: '600' }, Text).style
  ).not.toHaveProperty('fontFamily')
  expect(
    getSplitStylesFor({ fontFamily: 'CustomFace', fontWeight: '600' }, Text).style
  ).toMatchObject({ fontFamily: 'CustomFace', fontWeight: 600 })
})
