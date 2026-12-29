process.env.THESTRALUI_TARGET = 'web'

import { SelectViewportFrame } from '@thestralui/ui/components/forms/select/select-viewport'
import { beforeAll, describe, expect, test } from 'vitest'

import config from '@thestralui/test-config'
import {
  StyleObjectProperty,
  StyleObjectValue,
  createThestralUI,
  getConfig,
} from 'thestralui/styling'
import { simplifiedGetSplitStyles } from './utils'

let lightTheme: any

beforeAll(() => {
  createThestralUI(config.getDefaultThestralUIConfig())
  lightTheme = getConfig().themes.light
})

function findRuleValue(rulesToInsert: Record<string, any>, property: string): any {
  for (const rule of Object.values(rulesToInsert)) {
    if (rule[StyleObjectProperty] === property) {
      return rule[StyleObjectValue]
    }
  }
  return undefined
}

describe('Select.Viewport neutral behavior frame', () => {
  test('does not supply framework-owned elevation', () => {
    const { viewProps } = simplifiedGetSplitStyles(
      SelectViewportFrame,
      {},
      { theme: lightTheme, themeName: 'light' }
    )
    expect(viewProps.elevation).toBeUndefined()
  })

  test('retains an explicit caller-owned box shadow', () => {
    const { rulesToInsert } = simplifiedGetSplitStyles(
      SelectViewportFrame,
      { boxShadow: '0 4px 8px red' },
      { theme: lightTheme, themeName: 'light' }
    )
    const boxShadow = findRuleValue(rulesToInsert, 'boxShadow')
    expect(boxShadow).toBe('0 4px 8px red')
  })
})
