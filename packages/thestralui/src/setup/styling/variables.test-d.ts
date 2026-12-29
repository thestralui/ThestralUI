/**
 * type tests for createThestralUI({ variables }) inference
 */

import { describe, expectTypeOf, test } from 'vitest'
import { createThestralUI } from '../createThestralUI'
import type { GenericVariables } from '@thestralui/ui/styling/types/types'

describe('config variables inference', () => {
  test('variables keys merge into every theme type', () => {
    const config = createThestralUI({
      tokens: {
        color: { blue: 'blue' },
        space: { 1: 4 },
        size: { 1: 4 },
        radius: { 1: 4 },
        zIndex: { 1: 1 },
      },
      themes: {
        light: { background: '#fff', color: '#000' },
        dark: { background: '#000', color: '#fff' },
      },
      variables: {
        surfaceBorder: 'color',
        disabledOpacity: 0.5,
        accent: { light: '#001', dark: '#ffe' },
      },
    })

    type Themes = (typeof config)['themes']
    expectTypeOf<keyof Themes['light']>().toEqualTypeOf<
      'background' | 'color' | 'surfaceBorder' | 'disabledOpacity' | 'accent'
    >()
    expectTypeOf<Themes['dark']['disabledOpacity']['val']>().toEqualTypeOf<number>()
    // scheme-scoped values collapse to the single scheme value type
    expectTypeOf<Themes['light']['accent']['val']>().toEqualTypeOf<string>()
  })

  test('GenericVariables accepts literals, references, and scheme pairs', () => {
    const good: GenericVariables = {
      ref: 'borderColor',
      literal: 10,
      easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
      scoped: { light: '#fff', dark: '#000' },
    }
    expectTypeOf(good).toMatchTypeOf<GenericVariables>()

    expectTypeOf<{ scoped: { light: [] } }>().not.toExtend<GenericVariables>()
    expectTypeOf<{ scoped: { light: '#fff' } }>().not.toExtend<GenericVariables>()
  })
})
