import { getRuntime } from '../../runtime/runtime'
import { matchesMediaQuery } from '../../../../core/src/style/config/media'
import type { MediaQueries, MediaQueryState } from '../types/types'

export let mediaState: MediaQueryState = {} as any

export const setMediaState = (next: MediaQueryState) => {
  snapshots().current = mediaState = next
}

export const mediaQueryConfig: MediaQueries = {}

function snapshots() {
  return (getRuntime().queries ??= { current: {}, config: {} }) as {
    current: MediaQueryState
    config: MediaQueries
  }
}

export const getMedia = () => snapshots().current

// Only configuration replaces the active queries. A state update from another
// entry can change matched flags without taking ownership of the query table.
export function setMediaQueries(media: MediaQueries) {
  for (const key in mediaQueryConfig) delete mediaQueryConfig[key]
  snapshots().config = Object.assign(mediaQueryConfig, media)
}

export function mediaKeyMatch(
  key: string,
  dimensions: { width: number; height: number }
) {
  return matchesMediaQuery(snapshots().config[key], dimensions)
}
