import { runtimeState } from '../../runtime/runtime'
import { matchesMediaQuery } from '@thestralui/core/style/config/media'
import type { MediaQueries, MediaQueryState } from '../types/types'

// Public snapshots belong to the graph that configured them. Runtime
// readers follow the active configuration even across module formats.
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

export const getMediaQueries = () => (runtimeState().queries ?? {}) as MediaQueries

export function mediaKeyMatch(
  key: string,
  dimensions: { width: number; height: number }
) {
  return matchesMediaQuery(
    ((runtimeState().queries ?? {}) as MediaQueries)[key],
    dimensions
  )
}
