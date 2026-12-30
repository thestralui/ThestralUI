export * from '@thestralui/core/style/grammar/tokenCategories'

import {
  propToTokenCategoryCode as nativeTokenCategories,
  tokenCategoryNames,
} from '@thestralui/core/style/grammar/tokenCategories'

import { createTokenCategoryTable } from '@thestralui/core/style/vocabulary/token-categories'

export const propToTokenCategoryCode =
  process.env.THESTRALUI_TARGET === 'web'
    ? createTokenCategoryTable('web')
    : nativeTokenCategories

type TokenCategories = Record<
  'radius' | 'size' | 'zIndex' | 'color',
  Record<string, true>
>

// public compatibility view. each category materializes only when a caller reads it
export const tokenCategories = /* @__PURE__ */ createCategoryViews()

function createCategoryViews(): TokenCategories {
  const tokenCategories = {} as TokenCategories
  for (const category of ['radius', 'size', 'zIndex', 'color'] as const) {
    let view: Record<string, true> | undefined
    Object.defineProperty(tokenCategories, category, {
      enumerable: true,
      get() {
        if (view) return view
        view = {}
        const code = tokenCategoryNames.indexOf(category)
        for (const property in propToTokenCategoryCode) {
          if (propToTokenCategoryCode[property] === code) view[property] = true
        }
        return view
      },
    })
  }
  return tokenCategories
}
