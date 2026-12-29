import type { createStyleProperties } from '../../../core/src/style/vocabulary/properties'

export { composeEventHandlers } from './composeEventHandlers'
export {
  type MediaStyleObject,
  type StyleObject,
  StyleObjectIdentifier,
  StyleObjectRules,
} from '../../../core/src/style/to-css/types'
export { simpleHash } from '../../../core/src/style/hash'
export { cssShorthandLonghands } from '../../../core/src/style/vocabulary/properties'
export {
  getThemeClassNames,
  getThemeScheme,
} from '../../../core/src/theme/themeClassNames'
export { reservedThemeProps } from '../../../core/src/theme/reservedThemeProps'
export { createFont } from '../../../core/src/typography/create-family'
export { needsDefaultAndroidTypeface } from '../../../core/src/typography/androidTypeface'

type Tables = ReturnType<typeof createStyleProperties>
export const nonAnimatableStyleProps: Tables['nonAnimatableStyleProps']
export const stylePropsUnitless: Tables['stylePropsUnitless']
export const stylePropsTransform: Tables['stylePropsTransform']
export const stylePropsTextOnly: Tables['stylePropsTextOnly']
export const stylePropsText: Tables['stylePropsText']
export const stylePropsInput: Tables['stylePropsInput']
export const stylePropsAll: Tables['stylePropsAll']
export const validStyles: Tables['validStyles']
export const stylePropsView: Tables['stylePropsView']
