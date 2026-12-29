'use client'

import { MEDIA } from './constants'

export const helpers = {}

export const getTheme = (key: string, fallback?: string): any => {
  if (typeof window === 'undefined') return undefined
  let theme
  try {
    theme = localStorage.getItem(key) || undefined
  } catch {
    // Unsupported
  }
  return theme || fallback
}

export const getSystemTheme = (e?: MediaQueryList): 'dark' | 'light' => {
  if (!e) {
    if (typeof window === 'undefined' || !window.matchMedia) return 'light'
    e = window.matchMedia(MEDIA)
  }

  const isDark = e.matches
  const systemTheme = isDark ? 'dark' : 'light'
  return systemTheme
}
