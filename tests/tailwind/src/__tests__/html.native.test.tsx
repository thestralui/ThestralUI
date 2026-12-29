import type { FixtureTokens } from './fixtureConfig'
import { beforeAll, describe, expect, test } from 'vitest'

import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, getConfig } from 'thestralui/styling'
import { html as regularHtml } from 'thestralui/styling'
import { html, styled } from 'thestralui/tailwind'
import { splitTailwindStyles, styleOf } from './utils'

/**
 * On native each tag is a wrapper that maps dom props to their react native
 * spelling around the styling component. Rebuilding a tag on another frontend
 * has to keep that wrapper, so these check both halves survive.
 */
beforeAll(() => {
  createThestralUI(getDefaultThestralUIConfig('native') as any)
})

describe('html on the tailwind frontend, native', () => {
  test('covers every tag the regular html does, without sharing components', () => {
    expect(Object.keys(html).sort()).toEqual(Object.keys(regularHtml).sort())
    for (const tag of Object.keys(html) as (keyof typeof html)[]) {
      // a tag native does not support is one shared thrower, with nothing to build
      if (!(regularHtml[tag] as any).staticConfig) {
        expect(html[tag]).toBe(regularHtml[tag])
        continue
      }
      expect(html[tag]).not.toBe(regularHtml[tag])
    }
  })

  test('resolves a class string through the config', () => {
    const style = styleOf(splitTailwindStyles(html.div as any, { className: 'p-4' }))
    expect(style.paddingTop).toBe(
      (getConfig().tokensParsed as FixtureTokens).space['4'].val
    )
  })

  test('keeps the dom prop mapping wrapper', () => {
    expect(typeof (html.div as any).rebindDOMTag).toBe('function')
    expect((html.div as any).displayName).toBe('div')
  })

  test('styled(html.div, baseClassName, { variants }) preserves base layout classes over block defaults and keeps the dom wrapper', () => {
    const StyledHtmlRow = styled(
      html.div,
      'flex flex-row items-center gap-2 p-3 rounded-xl',
      {
        variants: {
          active: {
            true: 'bg-blue-5',
            false: 'bg-color-2',
          },
        },
        defaultVariants: { active: false },
      }
    )
    expect(typeof (StyledHtmlRow as any).rebindDOMTag).toBe('function')
    const style = styleOf(splitTailwindStyles(StyledHtmlRow as any, {}))
    expect(style.flexDirection).toBe('row')
    expect(style.alignItems).toBe('center')
    expect(style.gap).toBe((getConfig().tokensParsed as FixtureTokens).space['2'].val)
  })
})
