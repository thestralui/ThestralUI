/**
 * Web Alignment Compiler Tests - Web Platform
 *
 * These tests verify that the compiler correctly handles web-aligned props
 * and that RN-specific props are not extracted after migration.
 */

import * as React from 'react'
import { expect, test } from 'vitest'

import { extractForWeb } from './lib/extract'

window['React'] = React

test('aria-label is preserved in extracted output', async () => {
  const output = await extractForWeb(
    `
    import { View } from 'thestralui/styling'
    export function Test() {
      return <View aria-label="Test label" />
    }
  `,
    {
      options: {
        platform: 'web',
        components: ['thestralui/styling'],
      },
    }
  )

  expect(output?.js).toContain('aria-label')
  expect(output?.js).toContain('Test label')
})

test('role is preserved in extracted output', async () => {
  const output = await extractForWeb(
    `
    import { View } from 'thestralui/styling'
    export function Test() {
      return <View role="button" />
    }
  `,
    {
      options: {
        platform: 'web',
        components: ['thestralui/styling'],
      },
    }
  )

  expect(output?.js).toContain('role')
  expect(output?.js).toContain('button')
})

test('aria-hidden is preserved in extracted output', async () => {
  const output = await extractForWeb(
    `
    import { View } from 'thestralui/styling'
    export function Test() {
      return <View aria-hidden={true} />
    }
  `,
    {
      options: {
        platform: 'web',
        components: ['thestralui/styling'],
      },
    }
  )

  expect(output?.js).toContain('aria-hidden')
})

test('id is preserved in extracted output', async () => {
  const output = await extractForWeb(
    `
    import { View } from 'thestralui/styling'
    export function Test() {
      return <View id="my-element" width={100} />
    }
  `,
    {
      options: {
        platform: 'web',
        components: ['thestralui/styling'],
      },
    }
  )

  // id should be in the output (check both js and the whole thing)
  const fullOutput = JSON.stringify(output)
  expect(fullOutput).toContain('my-element')
})

test('tabIndex is preserved in extracted output', async () => {
  const output = await extractForWeb(
    `
    import { View } from 'thestralui/styling'
    export function Test() {
      return <View tabIndex={0} />
    }
  `,
    {
      options: {
        platform: 'web',
        components: ['thestralui/styling'],
      },
    }
  )

  expect(output?.js).toContain('tabIndex')
})

test('a stack with onClick keeps its keyboard activation after web extraction', async () => {
  const output = await extractForWeb(
    `
    import { View } from 'thestralui/styling'
    export function Test(props) {
      return <View onClick={props.handler} width={100}>Pay bill</View>
    }
  `,
    {
      options: {
        platform: 'web',
        components: ['thestralui/styling'],
      },
    }
  )

  expect(output.js).toContain('<View onClick={props.handler}')
})

test('onPointerDown is preserved in extracted output', async () => {
  const output = await extractForWeb(
    `
    import { View } from 'thestralui/styling'
    export function Test(props) {
      return <View onPointerDown={props.handler} width={100} />
    }
  `,
    {
      options: {
        platform: 'web',
        components: ['thestralui/styling'],
      },
    }
  )

  const fullOutput = JSON.stringify(output)
  expect(fullOutput).toContain('onPointerDown')
})

test('boxShadow is extracted to CSS correctly', async () => {
  const output = await extractForWeb(
    `
    import { View } from 'thestralui/styling'
    export function Test() {
      return <View boxShadow="0 2px 10px rgba(0,0,0,0.5)" />
    }
  `,
    {
      options: {
        platform: 'web',
        components: ['thestralui/styling'],
      },
    }
  )

  expect(output?.styles).toContain('box-shadow')
})

test.each([
  'accessibilityRole="tab" accessibilityState={props.state} accessibilityLabel="Dining"',
  'accessibilityLabelledBy={props.ids}',
])('retains the host that maps %s to ARIA', async (attributes) => {
  const output = await extractForWeb(
    `
      import { View } from 'thestralui/styling'
      export function Test(props) {
        return <View ${attributes} />
      }
    `,
    { options: { platform: 'web', components: ['thestralui/styling'] } }
  )
  expect(output?.js).toContain('<View accessibility')
})

test('an element supplied as a list slot can still receive native layout props when cloned', async () => {
  const output = await extractForWeb(
    `
      import { View } from 'thestralui/styling'
      import { FlatList } from 'react-native'
      export function Test() {
        return <FlatList ListEmptyComponent={<View padding={10}><View width={20} /></View>} />
      }
    `,
    { options: { platform: 'web', components: ['thestralui/styling'] } }
  )
  expect(output?.js).toMatch(/ListEmptyComponent=\{\s*<View\b/)
  expect(output?.js).toContain('<div')
})

test.each([
  [
    'JSX',
    '<View padding={10}><View width={20}/></View>',
    '<FlatList ListEmptyComponent={result}/>',
    /<View padding=/g,
    /<div className=/g,
  ],
  [
    'jsx-runtime',
    'jsx(View,{padding:10,children:jsx(View,{width:20})})',
    'jsx(FlatList,{ListEmptyComponent:result})',
    /jsx\(View,/g,
    /jsx\("div",/g,
  ],
  [
    'createElement',
    'createElement(View,{padding:10},createElement(View,{width:20}))',
    'createElement(FlatList,{ListEmptyComponent:result})',
    /createElement\(View,/g,
    /createElement\("div",/g,
  ],
] as const)(
  '%s keeps conditional, parenthesized and aliased slot roots clonable',
  async (_, element, list, roots, descendants) => {
    const result = await extractForWeb(`
    import { View } from 'thestralui/styling'
    import { FlatList } from 'react-native'
    import { jsx } from 'react/jsx-runtime'
    import { createElement } from 'react'
    export function List({ready, wide}) {
      const initial = (${element})
      const alternate = initial
      const result = ready && (wide ? alternate : (${element}))
      return ${list}
    }
  `)
    expect(result.js.match(roots)).toHaveLength(2)
    expect(result.js.match(descendants)).toHaveLength(2)
  }
)

test('styled native accessibility defaults retain their mapping on the client', async () => {
  const result = await extractForWeb(`
    import { View, styled } from 'thestralui/styling'
    import { jsx } from 'react/jsx-runtime'
    const Tab = styled(View, { accessibilityRole: 'tab', accessibilityState: {selected: true} })
    export const selected = jsx(Tab, {width: 20})
  `)
  expect(result.js).toContain('jsx(Tab,')
})

test('focusable is NOT converted to tabIndex', async () => {
  const output = await extractForWeb(
    `
    import { View } from 'thestralui/styling'
    export function Test() {
      return <View focusable={true} />
    }
  `,
    {
      options: {
        platform: 'web',
        components: ['thestralui/styling'],
      },
    }
  )

  // focusable is no longer converted - use tabIndex directly
  expect(output?.js).not.toContain('tabIndex')
})

test('onPress keeps the component on the runtime event path', async () => {
  const output = await extractForWeb(
    `
    import { View } from 'thestralui/styling'
    export function Test(props) {
      return <View onPress={props.handler} />
    }
  `,
    {
      options: {
        platform: 'web',
        components: ['thestralui/styling'],
      },
    }
  )

  expect(output?.js).toContain('<View onPress')
  expect(output?.js).not.toContain('<div onPress')
})

test('onClick is preserved in extracted output', async () => {
  const output = await extractForWeb(
    `
    import { View } from 'thestralui/styling'
    export function Test(props) {
      return <View onClick={props.handler} width={100} />
    }
  `,
    {
      options: {
        platform: 'web',
        components: ['thestralui/styling'],
      },
    }
  )

  // onClick with a prop reference should be preserved
  const fullOutput = JSON.stringify(output)
  expect(fullOutput).toContain('onClick')
})

test('accessibilityLabel is NOT converted to aria-label', async () => {
  const output = await extractForWeb(
    `
    import { View } from 'thestralui/styling'
    export function Test() {
      return <View accessibilityLabel="Test label" />
    }
  `,
    {
      options: {
        platform: 'web',
        components: ['thestralui/styling'],
      },
    }
  )

  // accessibilityLabel is no longer converted - use aria-label directly
  expect(output?.js).not.toContain('aria-label')
})

test('accessibilityRole is NOT converted to role', async () => {
  const output = await extractForWeb(
    `
    import { View } from 'thestralui/styling'
    export function Test() {
      return <View accessibilityRole="button" />
    }
  `,
    {
      options: {
        platform: 'web',
        components: ['thestralui/styling'],
      },
    }
  )

  // accessibilityRole is no longer converted - use role directly
  expect(output?.js).not.toContain('role":')
})
