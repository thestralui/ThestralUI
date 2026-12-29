import { getRuntime } from '../../runtime/runtime'
import { matchesMediaQuery } from '../../../../core/src/style/config/media'
import type { MediaQueries, MediaQueryState } from '../types/types'

export let mediaState: MediaQueryState = {} as any

export const setMediaState = (next: MediaQueryState) => {
  const live = snapshots()
  live.config = mediaQueryConfig
  live.current = mediaState = next
}

export const mediaQueryConfig: MediaQueries = {}

function snapshots() {
  return (getRuntime().queries ??= { current: mediaState, config: mediaQueryConfig }) as {
    current: MediaQueryState
    config: MediaQueries
  }
}

export const getMedia = () => snapshots().current

export const mediaKeys = new Set<string>()

export function mediaKeyMatch(
  key: string,
  dimensions: { width: number; height: number }
) {
  return matchesMediaQuery(snapshots().config[key], dimensions)
}
