'use client'

export function insertFontStyle(id: string, cssRuleSets: string) {
  if (typeof document === 'undefined') return
  const existing = document.querySelector(`#${id}`)
  const style = document.createElement('style')
  style.id = id
  style.appendChild(document.createTextNode(cssRuleSets))
  document.head.appendChild(style)
  if (existing) {
    existing.parentElement?.removeChild(existing)
  }
}
