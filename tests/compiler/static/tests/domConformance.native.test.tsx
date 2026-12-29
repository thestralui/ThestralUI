import * as React from 'react'
import { NATIVE_BACKING } from '@thestralui/compiler/html/native-backing'
import { EVENTS, TAGS, TAG_NAMES } from '@thestralui/core/html'
import { expect, test } from 'vitest'

import { extractForNative } from './lib/extract'

window['React'] = React

test('every supported semantic tag lowers to its declared primitive', async () => {
  const supported = TAG_NAMES.filter((tag) => TAGS[tag].native !== 'none')
  const output = await extractForNative(`
    import { html } from 'thestralui/styling'
    export const App = () => <>${supported.map((tag) => `<html.${tag} />`).join('')}</>
  `)

  expect(output.diagnostics).toEqual([])
  for (const [backingName, backing] of Object.entries(NATIVE_BACKING)) {
    const expected = supported.filter((tag) => TAGS[tag].backing === backingName)
    const count =
      output.code.match(new RegExp(`<__ThestralUI${backing.primitive}\\b`, 'g'))
        ?.length ?? 0
    expect(count, backing.primitive).toBe(expected.length)
  }
})

test('native lowering applies defaults, authored styles, roles and prop mappings', async () => {
  const output = await extractForNative(`
    import { html } from 'thestralui/styling'
    export const App = () => (
      <html.ol
        aria-busy
        aria-hidden
        aria-label="content"
        aria-valuenow={3}
        data-testid="root"
        hidden
        tabIndex={0}
        padding={8}
      />
    )
  `)

  expect(output.diagnostics).toEqual([])
  expect(output.code).toContain('<__ThestralUIDOMView')
  expect(output.code).toContain('"boxSizing":"content-box"')
  expect(output.code).toContain('"flexDirection":"column"')
  expect(output.code).toContain('"display":"none"')
  expect(output.code).toContain('"padding":8')
  expect(output.code).toContain('accessibilityState={{ busy: true }}')
  expect(output.code).toContain('accessibilityValue={{ now: 3 }}')
  expect(output.code).toContain('accessibilityLabel="content"')
  expect(output.code).toContain('accessibilityElementsHidden={true}')
  expect(output.code).toContain(
    'importantForAccessibility={(true) ? "no-hide-descendants" : "auto"}'
  )
  expect(output.code).toContain('testID="root"')
  expect(output.code).toContain('focusable={((0) ?? -1) >= 0}')
  expect(output.code).toContain('role={"list"}')
})

test('native text controls lower input semantics and standalone style handles', async () => {
  const output = await extractForNative(`
    import { html, style } from 'thestralui/dom'
    const field = style({ color: 'red', padding: 2 })
    export const App = () => (
      <>
        <html.input style={field} type="password" disabled />
        <html.textarea rows={4} readOnly />
        <html.span numberOfLines={3}>label</html.span>
      </>
    )
  `)

  expect(output.diagnostics).toEqual([])
  expect(output.code).toContain('const field = undefined')
  expect(output.code).not.toContain('style({')
  expect(output.code).toContain('secureTextEntry={true}')
  expect(output.code).toContain('editable={!(true)}')
  expect(output.code).toContain('multiline={true}')
  expect(output.code).toContain('numberOfLines={4}')
  expect(output.code).toContain('numberOfLines={3}')
  expect(output.code).toContain('"color":"red"')
  for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
    expect(output.code).toContain(`"padding${side}":2`)
  }
})

test('native DOM lowering transports semantic text metrics apart from host style', async () => {
  const output = await extractForNative(`
    import { html } from 'thestralui/dom'
    export const App = () => <html.div fontSize={20} lineHeight={1.5}>leading</html.div>
  `)

  expect(output.diagnostics).toEqual([])
  expect(output.code).toContain('"fontSize":20')
  expect(output.code).toContain('"lineHeight":1.5')
  expect(output.code).toContain('__textMetrics={{"fontSize":20,"lineHeight":1.5}}')
})

test('native DOM style() handles transport their semantic text metrics', async () => {
  const output = await extractForNative(`
    import { html, style } from 'thestralui/dom'
    const parent = style({ fontSize: 20, lineHeight: 1.5 })
    export const App = () => <html.div style={parent}>leading</html.div>
  `)

  expect(output.diagnostics).toEqual([])
  expect(output.code).toContain('"fontSize":20,"lineHeight":1.5')
  expect(output.code).toContain('__textMetrics={{"fontSize":20,"lineHeight":1.5}}')
})

test('native inline, array and conditional handles become a React Native style array', async () => {
  const output = await extractForNative(`
    import { jsx } from 'react/jsx-runtime'
    import { html, style } from 'thestralui/dom'
    const base = style({ color: 'red' })
    declare const active: boolean
    export const App = jsx(html.span, {
      style: [base, active && style({ fontWeight: 'bold' })],
      children: 'hello',
    })
  `)

  expect(output.diagnostics).toEqual([])
  expect(output.code).toContain('const base = undefined')
  expect(output.code).toContain('style: [')
  expect(output.code).toContain('(active) &&')
  expect(output.code).not.toContain('style({')
  expect(output.code).toContain('"color":"red"')
  expect(output.code).toContain('"fontWeight":"bold"')
})

test('native lowering rejects input types without a text-entry equivalent', async () => {
  const output = await extractForNative(`
    import { html } from 'thestralui/styling'
    export const App = () => <html.input type="checkbox" />
  `)

  expect(output.diagnostics.map(({ code, message }) => ({ code, message }))).toEqual([
    {
      code: 'local/unsupported-target',
      message: 'input type checkbox has no native text-entry control',
    },
  ])
})

test('native lowering rejects a dynamic input type instead of silently dropping it', async () => {
  const output = await extractForNative(`
    import { html } from 'thestralui/styling'
    declare const type: 'text' | 'password'
    export const App = () => <html.input type={type} />
  `)

  expect(output.diagnostics.map(({ code, message }) => ({ code, message }))).toEqual([
    {
      code: 'local/unsupported-target',
      message: 'html.input type must be statically known for native lowering',
    },
  ])
})

test('native style context clauses lower to the ThestralUI runtime context path', async () => {
  const output = await extractForNative(`
    import { html, style } from 'thestralui/dom'
    const contextual = style({
      color: 'red dark:blue',
      opacity: '1 press:0.5',
      padding: '4 sm:8',
    })
    export const App = () => <html.span style={contextual} />
  `)

  expect(output.diagnostics).toEqual([])
  expect(output.code).toContain('DOMRuntimeText as __ThestralUIDOMRuntimeText')
  expect(output.code).toContain('<__ThestralUIDOMRuntimeText')
  expect(output.code).toContain('__styles={[')
  expect(output.code).toContain('"color":"red dark:blue"')
  expect(output.code).toContain('"opacity":"1 press:0.5"')
  expect(output.code).toContain('"padding":"4 sm:8"')
  expect(output.code).toContain('const contextual = undefined')
})

test('native initial remains an explicit pinned-upstream limitation', async () => {
  const output = await extractForNative(`
    import { html, style } from 'thestralui/dom'
    const reset = style({ color: 'initial' })
    export const App = () => <html.span style={reset} />
  `)

  expect(output.diagnostics.map(({ code, message }) => ({ code, message }))).toEqual([
    {
      code: 'local/unsupported-target',
      message:
        'Native DOM style() does not support the CSS initial keyword, matching the pinned upstream limitation',
    },
  ])
})

test('literal text wrappers consume inherited styles in JSX and createElement', async () => {
  const output = await extractForNative(`
    import { createElement } from 'react'
    import { html } from 'thestralui/styling'
    export const JSX = () => <html.div color="red">literal</html.div>
    export const Runtime = () => createElement(html.div, { color: 'red' }, 'literal')
  `)

  expect(output.diagnostics).toEqual([])
  expect(output.code).toContain(
    '<__ThestralUIDOMText __inherit>literal</__ThestralUIDOMText>'
  )
  expect(output.code).toMatch(
    /__ThestralUICreateElement\d*\(__ThestralUIDOMText\d*, \{ __inherit: true \}, 'literal'\)/
  )
})

test('every declared event either lowers or produces its documented native diagnostic', async () => {
  const entries = Object.entries(EVENTS).map(([name, row]) => {
    const tag = name === 'onKeyDown' ? 'input' : row.tags === '*' ? 'div' : row.tags[0]!
    return { name, row, tag }
  })
  const output = await extractForNative(`
    import { html } from 'thestralui/styling'
    export const App = () => <>
      ${entries.map(({ name, tag }) => `<html.${tag} ${name}={() => {}} />`).join('\n')}
    </>
  `)
  const unsupported = entries.filter(({ row }) => row.native === 'none')

  expect(output.diagnostics).toHaveLength(unsupported.length)
  expect(
    output.diagnostics
      .map(({ blocking, message }) => ({ blocking, message }))
      .sort((left, right) => left.message.localeCompare(right.message))
  ).toEqual(
    unsupported
      .map(({ name }) => ({
        blocking: true,
        message: `${name} has no native DOM event equivalent`,
      }))
      .sort((left, right) => left.message.localeCompare(right.message))
  )
  for (const { name } of entries) {
    expect(output.code, name).toContain(name)
  }
})

test('dynamic hidden stays on the native runtime path', async () => {
  const output = await extractForNative(`
    import { html } from 'thestralui/styling'
    declare const hidden: true | 'hidden' | 'until-found'
    export const App = () => <html.div hidden={hidden} />
  `)

  expect(
    output.diagnostics.map(({ blocking, message }) => ({ blocking, message }))
  ).toEqual([
    {
      blocking: true,
      message: 'html.div hidden must be statically known for native lowering',
    },
  ])
  expect(output.code).toContain('<html.div hidden={hidden}')
})
