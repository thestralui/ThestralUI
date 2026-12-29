import { runtimeState } from '../../runtime/runtime'
import { matchesMediaQuery } from '../../../../core/src/style/config/media'
import type { MediaQueries, MediaQueryState } from '../types/types'

export let mediaState: MediaQueryState = {} as any

export const setMediaState = (next: MediaQueryState) => {
  runtimeState().matches = mediaState = next
}

export const mediaQueryConfig: MediaQueries = {}

export const getMedia = () => (runtimeState().matches ??= {}) as MediaQueryState

// Only configuration replaces the active queries. A state update from another
// entry can change matched flags without taking ownership of the query table.
export function setMediaQueries(media: MediaQueries) {
  for (const key in mediaQueryConfig) delete mediaQueryConfig[key]
  runtimeState().queries = Object.assign(mediaQueryConfig, media)
}

export function mediaKeyMatch(
  key: string,
  dimensions: { width: number; height: number }
) {
  return matchesMediaQuery(
    ((runtimeState().queries ?? {}) as MediaQueries)[key],
    dimensions
  )
}
