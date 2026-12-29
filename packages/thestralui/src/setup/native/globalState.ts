export function createGlobalState<T extends object>(
  key: string,
  defaultValue: T
): {
  get: () => T
  set: (next: T) => void
} {
  const GLOBAL_KEY = `__thestralui_${key}__`

  type ThestralUIGlobal = typeof globalThis & {
    [GLOBAL_KEY]?: T
  }

  function getGlobalState(): T {
    const g = globalThis as ThestralUIGlobal
    if (!g[GLOBAL_KEY]) {
      g[GLOBAL_KEY] = defaultValue
    }
    return g[GLOBAL_KEY]!
  }

  function setGlobalState(newState: T): void {
    ;(globalThis as ThestralUIGlobal)[GLOBAL_KEY] = newState
  }

  return {
    get: getGlobalState,
    set: setGlobalState,
  }
}
