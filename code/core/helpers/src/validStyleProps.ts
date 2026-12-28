import { isAndroid } from '@thestralui/constants'
import { createStyleProperties } from './styleProperties'

export { tokenCategories } from './tokenCategories'

// Name the table type once so declaration emit can refer to the existing
// property lists without serializing every CSS key a second time.
const tables: ReturnType<typeof createStyleProperties> =
  /* @__PURE__ */ createStyleProperties(
    process.env.THESTRALUI_TARGET === 'web',
    process.env.THESTRALUI_CSS_GRID === '1',
    isAndroid
  )

export const cssShorthandLonghands: typeof tables.cssShorthandLonghands =
  tables.cssShorthandLonghands
export const nonAnimatableStyleProps: typeof tables.nonAnimatableStyleProps =
  tables.nonAnimatableStyleProps
export const stylePropsUnitless: typeof tables.stylePropsUnitless =
  tables.stylePropsUnitless
export const stylePropsTransform: typeof tables.stylePropsTransform =
  tables.stylePropsTransform
export const stylePropsTextOnly: typeof tables.stylePropsTextOnly =
  tables.stylePropsTextOnly
export const stylePropsView: typeof tables.stylePropsView = tables.stylePropsView
export const stylePropsText: typeof tables.stylePropsText = tables.stylePropsText
export const stylePropsInput: typeof tables.stylePropsInput = tables.stylePropsInput
export const stylePropsAll: typeof tables.stylePropsAll = tables.stylePropsAll
export const validStyles: typeof tables.validStyles = tables.validStyles
