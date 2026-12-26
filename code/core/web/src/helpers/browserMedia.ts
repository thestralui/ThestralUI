'use client'

export function getBrowserMatchMedia() {
  return typeof window === 'undefined' ? undefined : window.matchMedia
}
