import { webPropsToSkip } from './webPropsToSkip'
import { skippedProps } from './skippedProps'
export { HOC_CLASSNAME_MARKER } from './skippedProps'

export const skipProps = skippedProps(
  process.env.THESTRALUI_TARGET,
  process.env.NODE_ENV,
  webPropsToSkip
)
