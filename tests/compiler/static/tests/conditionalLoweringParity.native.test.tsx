import { transform } from 'esbuild'
import { createRequire } from 'node:module'
import { compileFunction } from 'node:vm'
import * as React from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test } from 'vitest'

import { extractForNative } from './lib/extract'

window['React'] = React

test('lowers logical AND expression on native', async () => {
  const output = await extractForNative(`
    import { View } from 'thestralui/styling'
    export function Test({ active }) {
      return <View backgroundColor={active && 'red'} />
    }
  `)

  expect(output.diagnostics).toEqual([])
  expect(output.code).toContain('_withStableStyle')
  expect(output.code).toContain('_expressions={[active]}')
})

test('lowers nested ternaries to nested conditional expressions on native', async () => {
  const output = await extractForNative(`
    import { View } from 'thestralui/styling'
    export function Test({ status }) {
      return <View backgroundColor={status === 'err' ? 'red' : status === 'warn' ? 'yellow' : 'green'} />
    }
  `)

  expect(output.diagnostics).toEqual([])
  expect(output.code).toContain('_withStableStyle')
  expect(output.code).toContain(
    `_expressions={[(status === 'err') ? {"backgroundColor":"red"} : (status === 'warn') ? {"backgroundColor":"yellow"} : {"backgroundColor":"green"}]}`
  )
})

test('native nested ternaries and logical AND preserve null guards', async () => {
  const output = await extractForNative(`
    import { View } from 'thestralui/styling'
    export function Test({ item }) {
      return <View
        backgroundColor={item == null ? 'red' : item.active ? 'yellow' : 'green'}
        width={item && (item.active ? 40 : 20)}
      />
    }
  `)

  expect(output.diagnostics).toEqual([])
  expect(output.code).toContain('_withStableStyle')
  const { code } = await transform(output.code, {
    format: 'cjs',
    jsx: 'automatic',
    loader: 'tsx',
  })
  const compiled = {
    exports: {} as { Test: React.ComponentType<{ item: { active: boolean } | null }> },
  }
  compileFunction(code, ['require', 'module'])(createRequire(import.meta.url), compiled)
  const { Test } = compiled.exports
  for (const [item, color, width] of [
    [null, 'red', undefined],
    [{ active: true }, 'yellow', 40],
    [{ active: false }, 'green', 20],
  ] as const) {
    let rendered: TestRenderer.ReactTestRenderer
    await act(() => {
      rendered = TestRenderer.create(<Test item={item} />)
    })
    const style = Object.assign(
      {},
      ...rendered!.root.findByType('View' as any).props.style
    )
    expect(style.backgroundColor).toBe(color)
    expect(style.width).toBe(width)
    await act(() => rendered!.unmount())
  }
})

test('lowers multiple disjoint conditionals on native', async () => {
  const output = await extractForNative(`
    import { Text } from 'thestralui/styling'
    export function Test({ active, bold }) {
      return (
        <Text
          color={active ? 'red' : 'blue'}
          fontWeight={bold ? '700' : '400'}
        />
      )
    }
  `)

  expect(output.diagnostics).toEqual([])
  expect(output.code).toContain('_withStableStyle')
  expect(output.code).toContain('expressions[0] ? {"color":"red"} : {"color":"blue"}')
  expect(output.code).toContain(
    'expressions[1] ? {"fontWeight":700} : {"fontWeight":400}'
  )
})

test('lowers evaluable static spread with mixed style and non-style props on native', async () => {
  const output = await extractForNative(`
    import { View } from 'thestralui/styling'
    export function Test() {
      return <View {...{ backgroundColor: 'red', testID: 'my-view' }} />
    }
  `)

  expect(output.diagnostics).toEqual([])
  expect(output.code).toContain('{...{ "testID": "my-view" }}')
  expect(output.code).toContain('style={')
  expect(output.code).not.toContain('backgroundColor=')
})

test('preserves static spread precedence over an earlier conditional on native', async () => {
  const output = await extractForNative(`
    import { View } from 'thestralui/styling'
    export function Test({ active }) {
      return (
        <View
          backgroundColor={active ? 'red' : 'blue'}
          {...{ backgroundColor: 'green', testID: 'last-wins' }}
        />
      )
    }
  `)

  expect(output.diagnostics).toEqual([])
  expect(output.code).toContain('_expressions={[active]}')
  expect(output.code).toContain('{...{ "testID": "last-wins" }}')
  expect(output.code).toContain('"backgroundColor":"green"')
  expect(output.code).not.toContain('"backgroundColor":"red"')
  expect(output.code).not.toContain('"backgroundColor":"blue"')
})

test('lowers an imported evaluable spread on native', async () => {
  const output = await extractForNative(`
    import { View } from 'thestralui/styling'
    import { importedSpread } from './fixtures/conditional-lowering-import'
    export function Test() {
      return <View {...importedSpread} />
    }
  `)

  expect(output.diagnostics).toEqual([])
  expect(output.code).toContain('{...{ "id": "imported-spread" }}')
  expect(output.code).toContain('"backgroundColor":"purple"')
})

test('lowers mixed spreads in compiled prop objects on native', async () => {
  const output = await extractForNative(`
    import React from 'react'
    import { View } from 'thestralui/styling'
    export function Test() {
      return React.createElement(View, { ...{ backgroundColor: 'red', testID: 'compiled' } })
    }
  `)

  expect(output.diagnostics).toEqual([])
  expect(output.code).toContain('...{ "testID": "compiled" }')
  expect(output.code).toContain('"backgroundColor":"red"')
})

test('bails when multiple native conditionals resolve the same style key', async () => {
  const output = await extractForNative(`
    import { View } from 'thestralui/styling'
    export function Test({ inset, edge }) {
      return <View padding={inset ? 10 : 20} paddingLeft={edge ? 1 : 2} />
    }
  `)

  expect(output.code).toContain('<View padding=')
  expect(output.diagnostics.map(({ code }) => code)).toContain(
    'local/dynamic-style-value'
  )
})

test('keeps native DOM mixed spreads on the runtime mapping path', async () => {
  const output = await extractForNative(`
    import { html } from 'thestralui/styling'
    export function Test() {
      return <html.div {...{ backgroundColor: 'red', id: 'mapped-id' }} />
    }
  `)

  expect(output.code).toContain('<html.div {...{ backgroundColor:')
  expect(output.diagnostics.map(({ code }) => code)).toContain(
    'local/unsafe-style-spread'
  )
})

test('lowers a template-wrapped ternary the same way as the ternary it wraps', async () => {
  const wrapped = await extractForNative(`
    import { View } from 'thestralui/styling'
    export function Test({ active }) {
      return <View backgroundColor={\`\${active ? 'red' : 'blue'}\`} />
    }
  `)
  const bare = await extractForNative(`
    import { View } from 'thestralui/styling'
    export function Test({ active }) {
      return <View backgroundColor={active ? 'red' : 'blue'} />
    }
  `)

  expect(wrapped.diagnostics).toEqual([])
  expect(wrapped.code).toContain('_expressions={[active]}')
  expect(wrapped.code).toContain(
    'expressions[0] ? {"backgroundColor":"red"} : {"backgroundColor":"blue"}'
  )
  expect(wrapped.code).toBe(bare.code)
})
