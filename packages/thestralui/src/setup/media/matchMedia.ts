// web-only use platform:

import type { MatchMedia } from '@thestralui/web'

export const matchMedia: MatchMedia = globalThis['matchMedia']
