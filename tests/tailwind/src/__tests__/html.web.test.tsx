import { beforeAll, describe, expect, test } from 'vitest'

import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI } from 'thestralui/styling'
import { html as regularHtml } from 'thestralui/styling'
import { View, html } from 'thestralui/tailwind'
import { resolvedStyle, splitTailwindStyles } from './utils'

/**
 * `html` from this package is the same DOM contract as `html` from `thestralui`,
 * built on the Tailwind frontend: same tags, same element defaults, and a class
 * string rather than style props as the styling input.
 */
beforeAll(() => {
  createThestralUI(defaultConfig as any)
})

describe('html on the tailwind frontend', () => {
  test('covers every tag the regular html does, without sharing components', () => {
    expect(Object.keys(html).sort()).toEqual(Object.keys(regularHtml).sort())
    for (const tag of Object.keys(html) as (keyof typeof html)[]) {
      expect(html[tag]).not.toBe(regularHtml[tag])
    }
  })

  test('resolves a class string the same way View does', () => {
    const classes = 'px-4 rounded-lg bg-blue-500'
    const asHtml = resolvedStyle(
      splitTailwindStyles(html.div as any, { className: classes })
    )
    const asView = resolvedStyle(splitTailwindStyles(View as any, { className: classes }))
    expect(asHtml.paddingLeft).toBeTruthy()
    expect(asHtml.borderTopLeftRadius).toBeTruthy()
    expect(asHtml.backgroundColor).toBeTruthy()
    // a tag adds its semantic defaults on top, and the class still wins over
    // them; the browser-stylesheet undo is the :where(.is_DOM) host CSS, not a
    // resolved style prop, so an unpadded tag resolves no padding here
    expect(asHtml).toMatchObject(asView)
    expect(asHtml.paddingTop).toBeUndefined()
  })

  test('resolves a modifier', () => {
    const hovered = resolvedStyle(
      splitTailwindStyles(html.div as any, { className: 'hover:bg-red-500' }),
      'hover'
    )
    expect(hovered.backgroundColor).toBeTruthy()
  })

  test('keeps the tag element defaults', () => {
    // the generated button defaults, which keep a tag's semantic styling
    // identical across frontends (the browser-stylesheet undo is host CSS)
    expect((html.button as any).staticConfig.defaultProps).toMatchObject(
      (regularHtml.button as any).staticConfig.defaultProps
    )
  })

  test('leaves the regular html components on the regular frontend', () => {
    expect((regularHtml.div as any).staticConfig.styleFrontend).toBe(undefined)
    expect((html.div as any).staticConfig.styleFrontend).toBeTruthy()
  })
})
