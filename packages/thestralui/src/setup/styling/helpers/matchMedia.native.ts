import type { MatchMedia, MediaQueryList } from '@thestralui/ui/styling/types/types'
import { formatDiagnostic } from '@thestralui/ui/runtime/formatDiagnostic'
import { mediaObjectToString } from '@thestralui/ui/styling/media/mediaObjectToString'
import { mediaQueryConfig } from '@thestralui/ui/styling/media/mediaState'

const isProd = process.env.NODE_ENV === 'production'

let matchMediaImpl: MatchMedia = matchMediaFallback

export const matchMedia: MatchMedia = (...args) => matchMediaImpl(...args)

function matchMediaFallback(query: string): MediaQueryList {
  if (!process.env.IS_STATIC && !isProd && process.env.NODE_ENV === 'development') {
    const keys = Object.keys(mediaQueryConfig).filter(
      (key) => mediaObjectToString(mediaQueryConfig[key]) === query
    )
    console.warn(
      formatDiagnostic(
        'THESTRALUI_MATCH_MEDIA_NATIVE',
        'matchMedia',
        'no native matchMedia implementation is installed',
        'Call setupMatchMedia before configuring media queries',
        'keys,query',
        { keys, query }
      )
    )
  }
  return {
    match: (_a, _b) => false,
    addListener: () => {},
    removeListener: () => {},
    matches: false,
  }
}

export function setupMatchMedia(_: MatchMedia) {
  if (!isProd && process.env.NODE_ENV === 'development') {
    if (typeof _ !== 'function') {
      if (!process.env.IS_STATIC) {
        console.trace(
          `setupMatchMedia was called without a function, this can cause issues on native`,
          _
        )
      }
    }
  }

  matchMediaImpl = _
  Object.assign(globalThis, { matchMedia: _ })
}
