import { isWeb as runtimeIsWeb } from '../../../runtime/environment'

export const SCROLL_ARROW_THRESHOLD = 8
export const VIEWPORT_NAME = 'SelectViewport'

export const isWeb =
  process.env.THESTRALUI_TARGET === 'web' ||
  (process.env.THESTRALUI_TARGET !== 'native' && runtimeIsWeb)
