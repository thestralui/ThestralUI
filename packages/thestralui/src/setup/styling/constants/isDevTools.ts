export const isDevTools =
  process.env.NODE_ENV === 'development' &&
  typeof window !== 'undefined' &&
  globalThis.window === globalThis
