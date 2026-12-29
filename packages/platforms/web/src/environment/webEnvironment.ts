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
