import { createStyleProperties } from '../../../../core/src/style/vocabulary/properties'
import { isWeb, isAndroid } from './target'

export const { stylePropsUnitless } = createStyleProperties(
  isWeb,
  process.env.THESTRALUI_CSS_GRID === '1',
  isAndroid
)
