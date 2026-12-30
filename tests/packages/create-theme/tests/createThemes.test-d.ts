import { describe, expectTypeOf, test } from 'vitest'

import {
  createThemes,
  type ThemeDefinitionContext,
  type ThemeNames,
} from '@thestralui/core/theme/createThemes'

const tokens = {
  color: {
    white: '#fff',
    black: '#000',
    red: '#f00',
  },
} as const

type LevelParent = Record<string, unknown> & { level?: number }
function layers<Children extends object>(children: Children) {
  const raise =
    (by: number) =>
    ({
      parent,
    }: ThemeDefinitionContext<LevelParent>): {
      level: number
      children: Children
    } | null => ({
      level: Math.min((parent.level ?? 1) + by, 4),
      children,
    })
  return { level2: raise(1), level3: raise(2), level4: raise(3) }
}
const levels = layers(layers(layers(layers({}))))

// Infer T from the surrounding call, independently of the valid sample.
function checkInferred<T>(sample: NoInfer<T>, check: (value: T) => void): T {
  check(sample)
  return sample
}

describe('createThemes types', () => {
  test('derives recursively generated names and theme keys', () => {
    const tree = {
      light: { scheme: 'light', palette: 'gray' },
      dark: { scheme: 'dark', palette: 'gray' },
      children: {
        ...levels,
        red: { palette: 'red', children: levels },
      },
    } as const

    type Names = ThemeNames<typeof tree>
    expectTypeOf<'light_red_level2_level2'>().toMatchTypeOf<Names>()
    expectTypeOf<'dark_level4'>().toMatchTypeOf<Names>()
    expectTypeOf<'light_blue'>().not.toExtend<Names>()

    const themes = createThemes(tokens, tree, {
      getTheme: ({ recipe }) => ({
        background: recipe.scheme === 'light' ? 'white' : 'black',
        color: recipe.palette === 'gray' ? 'black' : 'red',
      }),
    })

    expectTypeOf(themes.light_red_level2_level2.background).toEqualTypeOf<string>()
    expectTypeOf(themes.dark_level4.color).toEqualTypeOf<string>()
    expectTypeOf(themes).not.toHaveProperty('light_blue')
    expectTypeOf(themes.light).not.toHaveProperty('border')
  })

  test('rejects invalid values and keys', () => {
    type Tree<Values extends Record<string, string>> = {
      light: { scheme: 'light'; values: Values }
      dark: { scheme: 'dark' }
    }
    type AcceptedTree<Values extends Record<string, string>> = Parameters<
      typeof createThemes<typeof tokens, Tree<Values>, { background: 'white' }>
    >[1]
    type Valid = { background: 'red' }
    type MissingToken = { background: 'missing' }
    type UnknownKey = { border: 'red' }
    expectTypeOf<Tree<Valid>>().toExtend<AcceptedTree<Valid>>()
    expectTypeOf<Tree<MissingToken>>().not.toExtend<AcceptedTree<MissingToken>>()
    expectTypeOf<Tree<UnknownKey>>().not.toExtend<AcceptedTree<UnknownKey>>()

    createThemes(
      tokens,
      { light: {}, dark: {} },
      {
        getTheme: () => ({
          background: checkInferred('white', (color) => {
            expectTypeOf<'white'>().toExtend<typeof color>()
            expectTypeOf<'missing'>().not.toExtend<typeof color>()
          }),
        }),
      }
    )
  })
})
