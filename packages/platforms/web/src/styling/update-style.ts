'use client'

import { getStyleNonce } from '@thestralui/web/server/node/request-store'

export function updateStyle(id: string, rules: string[]) {
  if (typeof document === 'undefined') return
  const existing = document.getElementById(id)
  const style = document.createElement('style')
  style.id = id
  if (getStyleNonce()) style.nonce = getStyleNonce()
  const css = rules.join('\n')
  const layer = process.env.THESTRALUI_CSS_LAYER
  style.textContent = layer && css ? `@layer ${layer} {\n${css}\n}` : css
  document.head.appendChild(style)
  if (existing) {
    existing.parentElement?.removeChild(existing)
  }
}
