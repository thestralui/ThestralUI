import React, { type useEffect } from 'react'

export const isWeb: boolean = true

// Some native hosts supply browser globals. The web environment requires a navigator and location.
export const isBrowser: boolean =
  typeof navigator !== 'undefined' && typeof location !== 'undefined'

export const isServer: boolean = isWeb && !isBrowser
export const isClient: boolean = isWeb && isBrowser

export const useIsomorphicLayoutEffect: typeof useEffect = isServer
  ? React.useEffect
  : React.useLayoutEffect

// In web source mode (Vite/webpack without pre-built dist), THESTRALUI_TARGET may not be set.
// Set it here so all process.env.THESTRALUI_TARGET runtime checks work correctly.
// In pre-built dist, the build tool inlines THESTRALUI_TARGET as a literal string,
// making this block dead code (if (!'web') → never executes).
if (!process.env.THESTRALUI_TARGET) {
  process.env.THESTRALUI_TARGET = 'web'
}
