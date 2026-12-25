'use client'

import { getStyleNonce } from '@thestralui/web/internal-runtime'

export function updateStyle(id: string, rules: string[]) {
  if (typeof document === 'undefined') return
  const existing = document.querySelector(`#${id}`)
  const style = document.createElement('style')
  style.id = id
  if (getStyleNonce()) style.nonce = getStyleNonce()
  style.appendChild(document.createTextNode(rules.join('\n')))
  document.head.appendChild(style)
  if (existing) {
    existing.parentElement?.removeChild(existing)
  }
}
