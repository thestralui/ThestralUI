import { createStyleProperties } from '@thestralui/core/style/vocabulary/properties'

export { composeEventHandlers } from './composeEventHandlers'
export {
  type MediaStyleObject,
  type StyleObject,
  StyleObjectIdentifier,
  StyleObjectRules,
} from '@thestralui/core/style/to-css/types'
export { simpleHash } from '@thestralui/core/style/hash'
export { cssShorthandLonghands } from '@thestralui/core/style/vocabulary/properties'
export {
  getThemeClassNames,
  getThemeScheme,
} from '@thestralui/core/theme/themeClassNames'
export { reservedThemeProps } from '@thestralui/core/theme/reservedThemeProps'
export { createFont } from '@thestralui/core/typography/create-family'
export { needsDefaultAndroidTypeface } from '@thestralui/core/typography/androidTypeface'

import { isAndroid } from '../runtime/environment'
// Name the table type once so declaration emit can refer to the existing
// property lists without serializing every CSS key a second time.
const tables: ReturnType<typeof createStyleProperties> =
  /* @__PURE__ */ createStyleProperties(
    process.env.THESTRALUI_TARGET === 'web',
    process.env.THESTRALUI_CSS_GRID === '1',
    isAndroid
  )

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
