import type { MatchMedia } from '@thestralui/contracts/environment/viewport'

import { NativeMediaQueryList } from './mediaQueryList.native'

export const matchMedia: MatchMedia = (query) => {
  return new NativeMediaQueryList(query)
}
