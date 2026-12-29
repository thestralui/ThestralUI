import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { expect, test } from 'vitest'
import { simplifiedGetSplitStyles } from './utils'
import { View, createThestralUI } from 'thestralui/styling'

createThestralUI(getDefaultThestralUIConfig('web'))

test.each([
  ['box-only', 'auto'],
  ['box-none', 'none'],
] as const)(
  'inline %s keeps a valid pointer policy and a descendant selector',
  (pointerEvents, style) => {
    const { viewProps } = simplifiedGetSplitStyles(
      View,
      { pointerEvents },
      { noClass: true }
    )
    expect(viewProps.style).toHaveProperty('pointerEvents', style)
    expect(viewProps['data-t-pointer-events']).toBe(pointerEvents)
  }
)
