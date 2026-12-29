'use client'

export function getDefaultDirection(): 'rtl' | 'ltr' {
  return typeof document !== 'undefined' && document.documentElement.dir === 'rtl'
    ? 'rtl'
    : 'ltr'
}
