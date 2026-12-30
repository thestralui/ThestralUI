/**
 * Web Alignment Tests - Web Platform
 *
 * Native accessibility aliases supply DOM attributes when an explicit web
 * value is absent. The DOM host itself receives web-standard props.
 */

import { View, Text, createThestralUI } from 'thestralui/styling'
import { beforeAll, describe, expect, test } from 'vitest'

import config from '@thestralui/test-config'
import { simplifiedGetSplitStyles } from './utils'

beforeAll(() => {
  createThestralUI(config.getDefaultThestralUIConfig())
})

describe('Web Alignment - Accessibility Props', () => {
  describe('Web props should work (aria-*, role)', () => {
    test('aria-label is passed through to viewProps', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        'aria-label': 'Test label',
      })

      expect(viewProps['aria-label']).toBe('Test label')
    })

    test('aria-labelledby is passed through to viewProps', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        'aria-labelledby': 'label-id',
      })

      expect(viewProps['aria-labelledby']).toBe('label-id')
    })

    test('aria-describedby is passed through to viewProps', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        'aria-describedby': 'desc-id',
      })

      expect(viewProps['aria-describedby']).toBe('desc-id')
    })

    test('role is passed through to viewProps', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        role: 'button',
      })

      expect(viewProps.role).toBe('button')
    })

    test('aria-hidden is passed through to viewProps', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        'aria-hidden': true,
      })

      expect(viewProps['aria-hidden']).toBe(true)
    })

    test('aria-disabled is passed through to viewProps', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        'aria-disabled': true,
      })

      expect(viewProps['aria-disabled']).toBe(true)
    })

    test('aria-checked is passed through to viewProps', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        'aria-checked': true,
      })

      expect(viewProps['aria-checked']).toBe(true)
    })

    test('aria-expanded is passed through to viewProps', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        'aria-expanded': true,
      })

      expect(viewProps['aria-expanded']).toBe(true)
    })

    test('aria-selected is passed through to viewProps', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        'aria-selected': true,
      })

      expect(viewProps['aria-selected']).toBe(true)
    })

    test('aria-busy is passed through to viewProps', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        'aria-busy': true,
      })

      expect(viewProps['aria-busy']).toBe(true)
    })

    test('aria-live is passed through to viewProps', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        'aria-live': 'polite',
      })

      expect(viewProps['aria-live']).toBe('polite')
    })

    test('aria-modal is passed through to viewProps', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        'aria-modal': true,
      })

      expect(viewProps['aria-modal']).toBe(true)
    })

    test('aria-valuemin/max/now/text are passed through to viewProps', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': 50,
        'aria-valuetext': '50%',
      })

      expect(viewProps['aria-valuemin']).toBe(0)
      expect(viewProps['aria-valuemax']).toBe(100)
      expect(viewProps['aria-valuenow']).toBe(50)
      expect(viewProps['aria-valuetext']).toBe('50%')
    })

    test('id is passed through to viewProps', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        id: 'my-element',
      })

      expect(viewProps.id).toBe('my-element')
    })
  })

  describe('native accessibility aliases on DOM hosts', () => {
    test('accessibilityLabel maps to aria-label', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        accessibilityLabel: 'Test label',
      })

      expect(viewProps['aria-label']).toBe('Test label')
      expect(viewProps).not.toHaveProperty('accessibilityLabel')
    })

    test('accessibilityRole maps to role', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        accessibilityRole: 'button',
      })

      expect(viewProps.role).toBe('button')
      expect(viewProps).not.toHaveProperty('accessibilityRole')
    })

    test('accessibilityLabelledBy maps to aria-labelledby', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        accessibilityLabelledBy: 'label-id',
      })

      expect(viewProps['aria-labelledby']).toBe('label-id')
      expect(viewProps).not.toHaveProperty('accessibilityLabelledBy')
    })

    test('explicit DOM labels and roles win in either prop order', () => {
      const dom = {
        'aria-label': 'Save',
        'aria-labelledby': 'heading',
        role: 'menuitem',
      } as const
      const native = {
        accessibilityLabel: 'Draft',
        accessibilityLabelledBy: 'hint',
        accessibilityRole: 'button',
      } as const
      for (const props of [
        { ...dom, ...native },
        { ...native, ...dom },
      ]) {
        expect(simplifiedGetSplitStyles(View, props).viewProps).toMatchObject(dom)
      }
    })

    test('accessibilityHint is NOT converted to aria-describedby', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        accessibilityHint: 'Test hint',
      })

      expect(viewProps['aria-describedby']).toBeUndefined()
      expect(viewProps['aria-description']).toBe('Test hint')
      expect(viewProps).not.toHaveProperty('accessibilityHint')
      const explicit = simplifiedGetSplitStyles(View, {
        'aria-describedby': 'hint-id',
        accessibilityHint: 'Read the instructions',
      })
      expect(explicit.viewProps['aria-describedby']).toBe('hint-id')
    })

    test('accessibilityElementsHidden maps to aria-hidden', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        accessibilityElementsHidden: true,
      })

      expect(viewProps['aria-hidden']).toBe(true)
      expect(viewProps).not.toHaveProperty('accessibilityElementsHidden')
      const explicit = simplifiedGetSplitStyles(View, {
        'aria-hidden': false,
        accessibilityElementsHidden: true,
      })
      expect(explicit.viewProps['aria-hidden']).toBe(false)
    })

    test('nativeID supplies a fallback DOM id', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        nativeID: 'my-element',
      })

      expect(viewProps.id).toBe('my-element')
      expect(viewProps).not.toHaveProperty('nativeID')
      const explicit = simplifiedGetSplitStyles(View, {
        id: 'dom-id',
        nativeID: 'native-id',
      })
      expect(explicit.viewProps.id).toBe('dom-id')
    })
  })

  describe('native accessibility aliases on text', () => {
    test('accessibilityHint is NOT converted to aria-describedby', () => {
      const { viewProps } = simplifiedGetSplitStyles(Text, {
        accessibilityHint: 'Test hint',
      })

      expect(viewProps['aria-describedby']).toBeUndefined()
      expect(viewProps['aria-description']).toBe('Test hint')
      expect(viewProps).not.toHaveProperty('accessibilityHint')
    })

    test('accessibilityElementsHidden maps to aria-hidden', () => {
      const { viewProps } = simplifiedGetSplitStyles(Text, {
        accessibilityElementsHidden: true,
      })

      expect(viewProps['aria-hidden']).toBe(true)
      expect(viewProps).not.toHaveProperty('accessibilityElementsHidden')
    })

    test('nativeID supplies a fallback DOM id', () => {
      const { viewProps } = simplifiedGetSplitStyles(Text, {
        nativeID: 'my-element',
      })

      expect(viewProps.id).toBe('my-element')
      expect(viewProps).not.toHaveProperty('nativeID')
    })
  })
})

describe('Web Alignment - Focus Props', () => {
  describe('Web props should work (tabIndex)', () => {
    test('tabIndex={0} makes element focusable', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        tabIndex: 0,
      })

      expect(viewProps.tabIndex).toBe(0)
    })

    test('tabIndex={-1} makes element not focusable', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        tabIndex: -1,
      })

      expect(viewProps.tabIndex).toBe(-1)
    })
  })

  describe('RN focus props are NOT converted', () => {
    test('focusable is NOT converted (use tabIndex instead)', () => {
      const { viewProps } = simplifiedGetSplitStyles(View, {
        focusable: true,
      })

      // focusable is no longer converted - use tabIndex directly
      expect(viewProps.tabIndex).toBeUndefined()
    })
  })
})

describe('Web Alignment - Event Handlers', () => {
  // Note: Event handler tests need to be done at the createComponent level
  // since getSplitStyles doesn't handle event attachment
  // These tests verify the props are passed through

  describe('Web event props should work', () => {
    test('onClick is passed through to viewProps', () => {
      const handler = () => {}
      const { viewProps } = simplifiedGetSplitStyles(View, {
        onClick: handler,
      })

      expect(viewProps.onClick).toBe(handler)
    })

    test('onPointerDown is passed through to viewProps', () => {
      const handler = () => {}
      const { viewProps } = simplifiedGetSplitStyles(View, {
        onPointerDown: handler,
      })

      expect(viewProps.onPointerDown).toBe(handler)
    })

    test('onPointerUp is passed through to viewProps', () => {
      const handler = () => {}
      const { viewProps } = simplifiedGetSplitStyles(View, {
        onPointerUp: handler,
      })

      expect(viewProps.onPointerUp).toBe(handler)
    })

    test('onMouseEnter is passed through to viewProps', () => {
      const handler = () => {}
      const { viewProps } = simplifiedGetSplitStyles(View, {
        onMouseEnter: handler,
      })

      expect(viewProps.onMouseEnter).toBe(handler)
    })

    test('onMouseLeave is passed through to viewProps', () => {
      const handler = () => {}
      const { viewProps } = simplifiedGetSplitStyles(View, {
        onMouseLeave: handler,
      })

      expect(viewProps.onMouseLeave).toBe(handler)
    })
  })

  describe('RN event props still work (kept for cross-platform compatibility)', () => {
    test('onPress is passed through to viewProps', () => {
      const handler = () => {}
      const { viewProps } = simplifiedGetSplitStyles(View, {
        onPress: handler,
      })

      // onPress is kept for cross-platform compatibility
      expect(viewProps.onPress).toBe(handler)
    })

    test('onPressIn is passed through to viewProps', () => {
      const handler = () => {}
      const { viewProps } = simplifiedGetSplitStyles(View, {
        onPressIn: handler,
      })

      expect(viewProps.onPressIn).toBe(handler)
    })

    test('onPressOut is passed through to viewProps', () => {
      const handler = () => {}
      const { viewProps } = simplifiedGetSplitStyles(View, {
        onPressOut: handler,
      })

      expect(viewProps.onPressOut).toBe(handler)
    })
  })
})

describe('Web Alignment - Shadow Props', () => {
  describe('Web props should work (boxShadow)', () => {
    test('boxShadow string is applied correctly', () => {
      const { rulesToInsert } = simplifiedGetSplitStyles(View, {
        boxShadow: '0 2px 10px rgba(0,0,0,0.5)',
      })

      const boxShadowRule = Object.values(rulesToInsert).find(
        (rule: any) => rule[0] === 'boxShadow'
      )
      expect(boxShadowRule).toBeDefined()
    })
  })

  describe('RN shadow props should NOT work after migration', () => {
    test('shadowColor/shadowOffset/shadowOpacity/shadowRadius should be deprecated', () => {
      // Keep compatibility for RN callers while only emitting the web standard.
      const { rulesToInsert, viewProps } = simplifiedGetSplitStyles(View, {
        shadowColor: 'red',
        shadowOffset: { width: 2, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
      })
      const shadows = Object.values(rulesToInsert).filter(
        (rule) => rule[0] === 'boxShadow'
      )
      expect(shadows).toHaveLength(1)
      expect(shadows[0]?.[4].join('')).toContain(
        'box-shadow:2px 4px 10px color-mix(in srgb, red 50%, transparent)'
      )
      for (const key of [
        'shadowColor',
        'shadowOffset',
        'shadowOpacity',
        'shadowRadius',
      ]) {
        expect(viewProps).not.toHaveProperty(key)
      }
    })
  })
})
