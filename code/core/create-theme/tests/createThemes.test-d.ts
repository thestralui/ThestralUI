import { describe, expectTypeOf, test } from 'vitest'

import {
  createThemes,
  type ThemeDefinitionContext,
  type ThemeNames,
  type ThemeInputValue,
} from '../src/createThemes'

const tokens = {
  color: {
    white: '#fff',
    black: '#000',
    red: '#f00',
  },
} as const

type LevelParent = Record<string, unknown> & { level?: number }
type LevelChildren<Depth extends number> = Depth extends 4
  ? {
      level2: LevelDefinition<3>
      level3: LevelDefinition<3>
      level4: LevelDefinition<3>
    }
  : Depth extends 3
    ? {
        level2: LevelDefinition<2>
        level3: LevelDefinition<2>
        level4: LevelDefinition<2>
      }
    : Depth extends 2
      ? {
          level2: LevelDefinition<1>
          level3: LevelDefinition<1>
          level4: LevelDefinition<1>
        }
      : Depth extends 1
        ? {
            level2: LevelDefinition<0>
            level3: LevelDefinition<0>
            level4: LevelDefinition<0>
          }
        : {}

type LevelDefinition<Depth extends number> = (
  context: ThemeDefinitionContext<LevelParent>
) => { level: number; children: LevelChildren<Depth> } | null

const levels = (): LevelChildren<4> => {
  const raise = (by: number): LevelDefinition<3> =>
    (({ parent }) => ({
      level: Math.min((parent.level ?? 1) + by, 4),
      children: levels() as LevelChildren<3>,
    })) as LevelDefinition<3>

  return { level2: raise(1), level3: raise(2), level4: raise(3) }
}

describe('createThemes types', () => {
  test('derives recursively generated names and theme keys', () => {
    const tree = {
      light: { scheme: 'light', palette: 'gray' },
      dark: { scheme: 'dark', palette: 'gray' },
      children: {
        ...levels(),
        red: { palette: 'red', children: levels() },
      },
    } as const

    type Names = ThemeNames<typeof tree>
    expectTypeOf<'light_red_level2_level2'>().toMatchTypeOf<Names>()
    expectTypeOf<'dark_level4'>().toMatchTypeOf<Names>()
    expectTypeOf<'light_blue'>().not.toExtend<Names>()

    const themes = createThemes(tokens, tree, {
      getTheme: ({ recipe }) => ({
        background: recipe.scheme === 'light' ? 'white' : 'black',
        color: recipe.palette === 'red' ? 'red' : 'black',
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

    type Recipe = Parameters<
      typeof createThemes<
        typeof tokens,
        { light: {}; dark: {} },
        Record<string, ThemeInputValue<typeof tokens>>
      >
    >[2]['getTheme']
    expectTypeOf<() => { background: 'missing' }>().not.toExtend<Recipe>()
  })
})
