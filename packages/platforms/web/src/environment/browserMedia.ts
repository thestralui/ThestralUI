'use client'

export type BrowserWindow = HTMLHtmlElement extends {
  ownerDocument: { defaultView: infer Host }
}
  ? NonNullable<Host>
  : never

export function getBrowserWindow(): BrowserWindow | undefined {
  return typeof window === 'undefined' ? undefined : window
}

type MatchMedia = BrowserWindow extends { matchMedia: infer Match } ? Match : never
export function getBrowserMatchMedia(): MatchMedia | undefined {
  return getBrowserWindow()?.matchMedia
}
