import { webPropsToSkip } from '../runtime/ports/webPropsToSkip'
import { skippedProps } from '@thestralui/core/style/resolve/skipProps'
export { HOC_CLASSNAME_MARKER } from '@thestralui/core/style/resolve/skipProps'

export const skipProps = skippedProps(
  process.env.THESTRALUI_TARGET,
  process.env.NODE_ENV,
  webPropsToSkip
)
