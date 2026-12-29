import { isClient } from './webEnvironment'

export const isChrome: boolean = /* @__PURE__ */ (() =>
  !!globalThis.navigator?.userAgent?.includes('Chrome'))()

export const isWebTouchable: boolean =
  isClient &&
  ('ontouchstart' in (globalThis.window || {}) || globalThis.navigator.maxTouchPoints > 0)

export const isTouchable: boolean = isWebTouchable
