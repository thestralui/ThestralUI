// web-only use platform:

import type { MatchMedia } from '../styling/index'

export const matchMedia: MatchMedia = globalThis['matchMedia']
