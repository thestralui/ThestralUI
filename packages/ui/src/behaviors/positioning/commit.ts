// The native anchor has no DOM measurement to flush.
export function flushSync<T>(callback: () => T): T {
  return callback()
}
