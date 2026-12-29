import { getBrowserMatchMedia } from './browserMedia'
import type {
  MatchMedia,
  MediaQueryList,
} from '../../../../contracts/src/environment/viewport'

export const matchMedia =
  (typeof window !== 'undefined' && getBrowserMatchMedia()) || matchMediaFallback

function matchMediaFallback(_: string): MediaQueryList {
  return {
    match: (_a, _b) => false,
    addListener() {},
    removeListener() {},
    matches: false,
  }
}

export function setupMatchMedia(_: MatchMedia) {
  // no-op web
}
