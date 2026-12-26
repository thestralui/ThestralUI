// Native scroll events have no pending DOM layout to flush.
export function flushSync<T>(callback: () => T): T {
  return callback()
}
