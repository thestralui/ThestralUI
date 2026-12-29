/**
 * Web Alignment Tests - Native Platform
 *
 * These tests verify that on native, web-standard props (aria-*, role, onClick)
 * are correctly mapped to their React Native equivalents.
 *
 * The key insight: Users write web props, native runtime maps them to RN props.
 */

import * as React from 'react'
import {
  Text,
  View,
  ThestralUIProvider,
  createThestralUI,
  getSplitStyles,
  isAndroid,
} from 'thestralui/styling'
import { render } from '@testing-library/react-native'
import { describe, expect, test } from 'vitest'

import { createOptimizedView } from '../../packages/platforms/native/src/rendering/optimized-view'
import config from '@thestralui/test-config'
import { domEventProps } from '@thestralui/ui/styling/html/domEventProps.native'

const nativeConfig = createThestralUI(config.getDefaultThestralUIConfig('native'))

function getSplitStylesFor(
  props: Record<string, any>,
  Component: Pick<typeof View | typeof Text, 'staticConfig'> = View
) {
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

const TextAncestor = React.createContext(false)

function OptimizedViewProbe({ viewProps }: { viewProps: Record<string, any> }) {
  return createOptimizedView(null, viewProps, { TextAncestor }, false)
}

function getOptimizedViewProps(viewProps: Record<string, any>) {
  const { UNSAFE_root } = render(<OptimizedViewProbe viewProps={viewProps} />)

  const hosts = UNSAFE_root.findAll((node) => Object.is(node.type, 'RCTView'))
  expect(hosts).toHaveLength(1)
  return hosts[0].props
}

describe('Web Alignment - Native Accessibility Mapping', () => {
  test('a slider reaches the native host with one Android adjustment path', () => {
    const onAccessibilityAction = () => {}
    const actions = [{ name: 'increment' }, { name: 'decrement' }]
    const host = getOptimizedViewProps({
      role: 'slider',
      'aria-valuemin': 0,
      'aria-valuenow': 3,
      'aria-valuemax': 6,
      accessibilityActions: actions,
      onAccessibilityAction,
      accessible: true,
    })
    expect(host.role).toBe('slider')
    expect(host.accessibilityRole).toBe(isAndroid ? undefined : 'adjustable')
    expect(host.accessibilityValue).toMatchObject({ min: 0, now: 3, max: 6 })
    expect(host.accessible).toBe(true)
    expect(host.accessibilityActions).toBe(actions)
    expect(host.onAccessibilityAction).toBe(onAccessibilityAction)
  })

  test('the optimized host receives the resolved role, state, modal flag and focusability', () => {
    const page = render(
      <ThestralUIProvider config={nativeConfig} defaultTheme="light">
        <View
          role="tab"
          testID="venue"
          aria-modal
          disabled
          tabIndex={-1}
          accessibilityState={{ selected: true }}
        >
          <Text>Venue</Text>
        </View>
      </ThestralUIProvider>
    )
    const target = page.getByTestId('venue', { includeHiddenElements: true })
    const host = getOptimizedViewProps({ ...target.props })
    expect(host).toMatchObject({
      accessibilityRole: 'tab',
      accessibilityLabel: 'Venue',
      accessibilityState: { disabled: true, selected: true },
      accessibilityViewIsModal: true,
      focusable: false,
    })
  })

  describe('Web aria-* props should map to RN accessibilityX props', () => {
    test('aria-label maps to accessibilityLabel on native', () => {
      const result = getSplitStylesFor({
        'aria-label': 'Test label',
      })

      // On native, aria-label should be converted to accessibilityLabel
      // This happens in createOptimizedView.native.tsx
      expect(result.viewProps['aria-label']).toBe('Test label')
    })

    test('role maps correctly on native', () => {
      const result = getSplitStylesFor({
        role: 'button',
      })

      // role should be passed through (createOptimizedView.native handles conversion)
      expect(result.viewProps.role).toBe('button')
    })

    test('aria-hidden is passed through on native', () => {
      const result = getSplitStylesFor({
        'aria-hidden': true,
      })

      expect(result.viewProps['aria-hidden']).toBe(true)
    })

    test('aria-disabled is passed through on native', () => {
      const result = getSplitStylesFor({
        'aria-disabled': true,
      })

      expect(result.viewProps['aria-disabled']).toBe(true)
    })

    test.each(['false', 'true'])(
      'native hosts receive a boolean for aria-disabled=%s',
      (value) => {
        const result = getSplitStylesFor({ 'aria-disabled': value })
        expect(result.viewProps['aria-disabled']).toBe(value === 'true')
      }
    )

    test('aria-checked is passed through on native', () => {
      const result = getSplitStylesFor({
        'aria-checked': true,
      })

      expect(result.viewProps['aria-checked']).toBe(true)
    })

    test('aria-expanded is passed through on native', () => {
      const result = getSplitStylesFor({
        'aria-expanded': true,
      })

      expect(result.viewProps['aria-expanded']).toBe(true)
    })

    test('aria-selected is passed through on native', () => {
      const result = getSplitStylesFor({
        'aria-selected': true,
      })

      expect(result.viewProps['aria-selected']).toBe(true)
    })

    test('aria-busy is passed through on native', () => {
      const result = getSplitStylesFor({
        'aria-busy': true,
      })

      expect(result.viewProps['aria-busy']).toBe(true)
    })

    test('aria-live is passed through on native', () => {
      const result = getSplitStylesFor({
        'aria-live': 'polite',
      })

      expect(result.viewProps['aria-live']).toBe('polite')
    })

    test.each(['polite', 'assertive', 'off'])(
      'Android text maps a %s live region directly on the changing label',
      (mode) => {
        for (const value of ['Guests · 2', 'Guests · 11']) {
          const { viewProps } = getSplitStylesFor(
            { 'aria-live': mode, 'aria-label': value },
            Text
          )
          expect(viewProps['aria-label']).toBe(value)
          if (isAndroid) {
            expect(viewProps.accessibilityLiveRegion).toBe(mode === 'off' ? 'none' : mode)
            expect(viewProps['aria-live']).toBeUndefined()
          } else {
            expect(viewProps['aria-live']).toBe(mode)
          }
        }
      }
    )

    test('aria-valuemin/max/now/text are passed through on native', () => {
      const result = getSplitStylesFor({
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': 50,
        'aria-valuetext': '50%',
      })

      expect(result.viewProps['aria-valuemin']).toBe(0)
      expect(result.viewProps['aria-valuemax']).toBe(100)
      expect(result.viewProps['aria-valuenow']).toBe(50)
      expect(result.viewProps['aria-valuetext']).toBe('50%')
    })

    test('id is passed through on native', () => {
      const result = getSplitStylesFor({
        id: 'my-element',
      })

      expect(result.viewProps.id).toBe('my-element')
    })
  })

  describe('RN accessibility props are NOT converted (v2)', () => {
    // These tests verify that RN-specific props are NOT converted
    // Users should use web-standard aria-* props instead

    test('accessibilityLabel is NOT converted (use aria-label)', () => {
      const result = getSplitStylesFor({
        accessibilityLabel: 'Test label',
      })

      // accessibilityLabel is no longer converted - use aria-label instead
      expect(result.viewProps['aria-label']).toBeUndefined()
    })

    test('accessibilityRole is NOT converted (use role)', () => {
      const result = getSplitStylesFor({
        accessibilityRole: 'button',
      })

      // accessibilityRole is no longer converted - use role instead
      expect(result.viewProps.role).toBeUndefined()
    })
  })
})

describe('Web Alignment - Native Focus Mapping', () => {
  test('optimized Android actions register native clicks and preserve keyboard opt-out', () => {
    const page = render(
      <ThestralUIProvider config={nativeConfig} defaultTheme="light">
        <View testID="choice" onPress={() => {}} />
        <View testID="opt-out" onPress={() => {}} tabIndex={-1} />
      </ThestralUIProvider>
    )
    const host = (id: string) =>
      getOptimizedViewProps({
        ...page.getByTestId(id, { includeHiddenElements: true }).props,
      })
    expect(host('choice').focusable).toBe(isAndroid ? true : undefined)
    expect(host('opt-out').focusable).toBe(false)
  })

  describe('Web tabIndex should map to native focusable', () => {
    test('tabIndex={0} is passed through on native', () => {
      const result = getSplitStylesFor({
        tabIndex: 0,
      })

      // tabIndex is converted to focusable in createOptimizedView.native.tsx
      expect(result.viewProps.tabIndex).toBe(0)
    })

    test('tabIndex={-1} is passed through on native', () => {
      const result = getSplitStylesFor({
        tabIndex: -1,
      })

      expect(result.viewProps.tabIndex).toBe(-1)
    })

    test('tabIndex={0} maps to focusable={true} in optimized native views', () => {
      expect(getOptimizedViewProps({ tabIndex: 0 }).focusable).toBe(true)
    })

    test('tabIndex={-1} maps to focusable={false} in optimized native views', () => {
      expect(getOptimizedViewProps({ tabIndex: -1 }).focusable).toBe(false)
    })
  })

  describe('RN focusable prop is NOT converted', () => {
    test('focusable is NOT converted (use tabIndex)', () => {
      const result = getSplitStylesFor({
        focusable: true,
      })

      // focusable is no longer converted - use tabIndex instead
      expect(result.viewProps.tabIndex).toBeUndefined()
    })

    test('focusable is removed from optimized native views', () => {
      expect(getOptimizedViewProps({ focusable: true }).focusable).toBeUndefined()
    })
  })
})

describe('Web Alignment - Native Event Mapping', () => {
  describe('Web event props should work on native (after migration)', () => {
    // A plain RN View filters web handlers. Native DOM frames opt into
    // handlers that their primitive can forward or adapt.
    const domFrame = {
      staticConfig: { ...View.staticConfig, neverSkipProps: domEventProps },
    }

    test('onClick should be passed through on native (needs migration: currently filtered)', () => {
      const handler = () => {}
      const props = { onClick: handler }
      const result = getSplitStylesFor(props, domFrame)
      expect(result.viewProps.onClick).toBe(handler)
      expect(getSplitStylesFor(props).viewProps).not.toHaveProperty('onClick')
    })

    test('onPointerDown should be passed through on native (needs migration: currently filtered)', () => {
      const handler = () => {}
      const props = { onPointerDown: handler }
      const result = getSplitStylesFor(props, domFrame)
      expect(result.viewProps.onPointerDown).toBe(handler)
      expect(getSplitStylesFor(props).viewProps).not.toHaveProperty('onPointerDown')
    })

    test('onPointerUp should be passed through on native (needs migration: currently filtered)', () => {
      const handler = () => {}
      const props = { onPointerUp: handler }
      const result = getSplitStylesFor(props, domFrame)
      expect(result.viewProps.onPointerUp).toBe(handler)
      expect(getSplitStylesFor(props).viewProps).not.toHaveProperty('onPointerUp')
    })
  })

  describe('RN event props still work (kept for cross-platform compatibility)', () => {
    test('onScroll is passed through on native ScrollViews', () => {
      const handler = () => {}
      const result = getSplitStylesFor({
        onScroll: handler,
      })

      expect(result.viewProps.onScroll).toBe(handler)
    })

    test('onPress is passed through on native', () => {
      const handler = () => {}
      const result = getSplitStylesFor({
        onPress: handler,
      })

      // onPress is kept for cross-platform compatibility
      expect(result.viewProps.onPress).toBe(handler)
    })

    test('onPressIn is passed through on native', () => {
      const handler = () => {}
      const result = getSplitStylesFor({
        onPressIn: handler,
      })

      expect(result.viewProps.onPressIn).toBe(handler)
    })

    test('onPressOut is passed through on native', () => {
      const handler = () => {}
      const result = getSplitStylesFor({
        onPressOut: handler,
      })

      expect(result.viewProps.onPressOut).toBe(handler)
    })
  })
})

describe('Web Alignment - Native Shadow Props', () => {
  describe('boxShadow should work on native (RN 0.76+)', () => {
    test('boxShadow is parsed to object format on native', () => {
      const result = getSplitStylesFor({
        boxShadow: '0 2px 10px rgba(0,0,0,0.5)',
      })

      // boxShadow is parsed to RN object format, preserving DynamicColorIOS compatibility
      expect(result.style?.boxShadow).toEqual([
        { offsetX: 0, offsetY: 2, blurRadius: 10, color: 'rgba(0,0,0,0.5)' },
      ])
    })
  })

  describe('Legacy shadow props should NOT work after migration', () => {
    // Existing RN props still work for unmigrated callers. A shadow authored
    // with boxShadow must remain a single RN shadow without legacy fields.
    const migrated = { boxShadow: '0 2px 10px rgba(0,0,0,0.5)' }

    test('shadowColor should be ignored after migration', () => {
      const legacy = getSplitStylesFor({ shadowColor: 'black' })
      expect(legacy.style?.shadowColor).toEqual('rgb(0,0,0)')
      const result = getSplitStylesFor(migrated)
      expect(result.style?.shadowColor).toBeUndefined()
    })

    test('shadowOffset should be ignored after migration', () => {
      const legacy = getSplitStylesFor({ shadowOffset: { width: 0, height: 2 } })
      expect(legacy.style?.shadowOffset).toEqual({ width: 0, height: 2 })
      const result = getSplitStylesFor(migrated)
      expect(result.style?.shadowOffset).toBeUndefined()
    })

    test('shadowOpacity should be ignored after migration', () => {
      const legacy = getSplitStylesFor({ shadowOpacity: 0.5 })
      expect(legacy.style?.shadowOpacity).toEqual(0.5)
      const result = getSplitStylesFor(migrated)
      expect(result.style?.shadowOpacity).toBeUndefined()
    })

    test('shadowRadius should be ignored after migration', () => {
      const legacy = getSplitStylesFor({ shadowRadius: 10 })
      expect(legacy.style?.shadowRadius).toEqual(10)
      const result = getSplitStylesFor(migrated)
      expect(result.style?.shadowRadius).toBeUndefined()
    })
  })
})
