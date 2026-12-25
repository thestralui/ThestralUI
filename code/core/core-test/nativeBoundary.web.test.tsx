import {
  controlCapabilities,
  getNativeCapabilities,
  resolveControl,
} from '@thestralui/constants'
import { _withNativeStyle } from '@thestralui/web'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'

test('DOM controls use web hosts while explicit previews still select device implementations', () => {
  const capabilities = getNativeCapabilities()
  expect(getNativeCapabilities()).toBe(capabilities)
  expect(Object.isFrozen(capabilities)).toBe(true)
  expect(Object.isFrozen(capabilities.modules)).toBe(true)
  expect(resolveControl('Glass')).toEqual({ kind: 'web' })
  expect(resolveControl('Glass', controlCapabilities('ios', 26))).toMatchObject({
    kind: 'native',
    module: 'ExpoGlassEffect',
  })
  expect(resolveControl('Glass', controlCapabilities('android', 35))).toMatchObject({
    kind: 'drawn',
    module: 'ThestralMaterialControls',
  })
})

test('DOM fallback forwards styles, props and children for both compiler call forms', () => {
  function Host({ style, children }: { style: object[]; children: React.ReactNode }) {
    return <div style={Object.assign({}, ...style)}>{children}</div>
  }
  const Styled = _withNativeStyle(Host, { opacity: 0.5 }, {}, 'view')
  const element = <Styled key="row">child</Styled>
  const inline = Styled.inline(element)
  expect(inline.key).toBe('row')
  expect(renderToStaticMarkup(element)).toBe('<div style="opacity:0.5">child</div>')
  expect(renderToStaticMarkup(inline)).toBe(renderToStaticMarkup(element))
})
