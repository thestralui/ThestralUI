'use client'

export type BrowserWindow = NonNullable<UIEvent['view']>

export function getBrowserWindow(): BrowserWindow | undefined {
  return typeof window === 'undefined' ? undefined : window
}

export function getBrowserMatchMedia() {
  return getBrowserWindow()?.matchMedia
}
