import type { MatchMedia } from './viewport'

import { NativeMediaQueryList } from './mediaQueryList.native'

export const matchMedia: MatchMedia = (query) => {
  return new NativeMediaQueryList(query)
}
