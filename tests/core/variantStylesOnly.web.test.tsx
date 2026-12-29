process.env.THESTRALUI_TARGET = 'web'

import { expect, test } from 'vitest'
import { View, createStyledHOC, createThestralUI, styled } from 'thestralui/styling'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { simplifiedGetSplitStyles } from './utils'

createThestralUI(getDefaultThestralUIConfig('web'))

// Inject a non-style property as a JavaScript caller can. The matching
// static rejection is covered in web/src/variantStyleOnly.test-d.ts.
const plainStyle = { 'aria-label': 'accent', 'data-accent': 'on', width: 10 }
const wrappedStyle = { width: 10 }
for (const style of [plainStyle, wrappedStyle]) Object.assign(style, { theme: 'red' })

const Plain = styled(View, {
  variants: { accent: { true: plainStyle } },
})

const Wrapped = createStyledHOC(View, (props, ref) => <View ref={ref} {...props} />)
const Skin = styled(Wrapped, {
  variants: { accent: { true: wrappedStyle } },
})

test('a variant keeps its styles and attributes and drops everything else', () => {
  for (const component of [Plain, Skin]) {
    const out = simplifiedGetSplitStyles(component, { accent: true })
    expect(out.viewProps.theme).toBeUndefined()
    expect(JSON.stringify(out.rulesToInsert)).toContain('{width:10px}')
  }
  const plain = simplifiedGetSplitStyles(Plain, { accent: true })
  expect(plain.viewProps['aria-label']).toBe('accent')
  expect(plain.viewProps['data-accent']).toBe('on')
})
