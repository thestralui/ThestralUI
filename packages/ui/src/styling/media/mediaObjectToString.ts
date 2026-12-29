import { serializeMediaQuery } from '../../../../core/src/style/config/media'
import type { MediaQueryObject } from '../types/types'

const cache = new WeakMap<MediaQueryObject, string>()
export function mediaObjectToString(query: string | MediaQueryObject) {
  if (typeof query === 'string') return query
  const cached = cache.get(query)
  if (cached !== undefined) return cached
  const value = serializeMediaQuery(query)
  cache.set(query, value)
  return value
}
