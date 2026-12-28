import type { MediaQueryObject } from './schema'

function camelToHyphen(str: string) {
  return str.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`).toLowerCase()
}

export function serializeMediaQuery(query: string | MediaQueryObject) {
  if (typeof query === 'string') {
    return query
  }
  const res = Object.entries(query)
    .map(([feature, value]) => {
      feature = camelToHyphen(feature)
      if (typeof value === 'string') {
        return `(${feature}: ${value})`
      }
      if (typeof value === 'number' && /[height|width]$/.test(feature)) {
        value = `${value}px`
      }
      return `(${feature}: ${value})`
    })
    .join(' and ')
  return res
}

export function matchesMediaQuery(
  mediaQueries: MediaQueryObject,
  dimensions: { width: number; height: number }
) {
  for (const query in mediaQueries) {
    const expectedVal = +mediaQueries[query]
    const isMax = query.startsWith('max')
    const isWidth = query.endsWith('Width')
    const givenVal = dimensions[isWidth ? 'width' : 'height']
    if (isMax ? givenVal >= expectedVal : givenVal <= expectedVal) return false
  }
  return true
}
