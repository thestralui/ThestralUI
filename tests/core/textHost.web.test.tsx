import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { beforeAll, expect, test } from 'vitest'
import { createThestralUI, Text, View } from 'thestralui/styling'
import { simplifiedGetSplitStyles } from './utils'

beforeAll(() => createThestralUI(getDefaultThestralUIConfig()))

test('the host maps accessibility metadata and native IDs to DOM attributes', () => {
  const { viewProps } = simplifiedGetSplitStyles(Text, {
    nativeID: 'caption',
    accessible: true,
    accessibilityHint: 'Drag to adjust',
    accessibilityValue: { min: 0, max: 100, now: 25, text: 'Quarter' },
    importantForAccessibility: 'no-hide-descendants',
  })
  expect(viewProps).toMatchObject({
    id: 'caption',
    'aria-description': 'Drag to adjust',
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': 25,
    'aria-valuetext': 'Quarter',
    'aria-hidden': true,
  })
  for (const key of [
    'nativeID',
    'accessible',
    'accessibilityHint',
    'accessibilityValue',
    'importantForAccessibility',
  ]) {
    expect(viewProps).not.toHaveProperty(key)
  }
  expect(
    simplifiedGetSplitStyles(View, { accessibilityElementsHidden: true }).viewProps
  ).toHaveProperty('aria-hidden', true)
})

test('explicit web naming and range attributes take priority over aliases', () => {
  const { viewProps } = simplifiedGetSplitStyles(View, {
    id: 'authored',
    'aria-description': 'Explicit',
    'aria-valuenow': 0,
    'aria-hidden': false,
    nativeID: 'alias',
    accessibilityHint: 'Fallback',
    accessibilityValue: { now: 25 },
    accessibilityElementsHidden: true,
  })
  expect(viewProps).toMatchObject({
    id: 'authored',
    'aria-description': 'Explicit',
    'aria-valuenow': 0,
    'aria-hidden': false,
  })
})
