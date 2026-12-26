export function memoize(
  func?: Function,
  resolver?: any
): { (...args: any[]): any; cache: Map<any, any> }
export function memoize(func?: unknown, resolver?: unknown) {
  if (
    typeof func !== 'function' ||
    (resolver != null && typeof resolver !== 'function')
  ) {
    throw new TypeError('Expected a function')
  }
  const invoke = func
  const memoized = function (this: unknown, ...args: unknown[]): unknown {
    const key: unknown = resolver ? resolver.apply(this, args) : args[0]
    const cache = memoized.cache

    if (cache.has(key)) {
      return cache.get(key)
    }
    const result: unknown = invoke.apply(this, args)
    memoized.cache = cache.set(key, result) || cache
    return result
  }
  memoized.cache = new (memoize.Cache || Map)<unknown, unknown>()
  return memoized
}

memoize.Cache = Map
