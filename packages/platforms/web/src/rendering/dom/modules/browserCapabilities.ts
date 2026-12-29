'use client'

// The server keeps the in-memory stylesheet and timer implementations. Browser
// feature detection only runs on the DOM path.
export function hasDocument() {
  return typeof window !== 'undefined' && !!window.document?.createElement
}

export function getRootDocument(): Document {
  if (typeof document === 'undefined') throw new Error('A stylesheet requires a document')
  return document
}

export function supportsTextDecoration() {
  if (typeof window === 'undefined') return false
  return (
    window.CSS != null &&
    window.CSS.supports != null &&
    (window.CSS.supports('text-decoration-line', 'none') ||
      window.CSS.supports('-webkit-text-decoration-line', 'none'))
  )
}

export function getIdleCallbacks() {
  if (typeof window === 'undefined' || typeof window.requestIdleCallback === 'undefined')
    return
  return { request: window.requestIdleCallback, cancel: window.cancelIdleCallback }
}
