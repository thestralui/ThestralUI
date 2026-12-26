'use client'

import { FONT_DATA_ATTRIBUTE_NAME } from '../constants/constants'

// Keep CSSOM operations out of the server's per-request rule store and font parser.
export function getDocumentSheets() {
  if (typeof document === 'undefined') return []
  return document.styleSheets || []
}

export function getRootStyle() {
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function')
    return null
  return getComputedStyle(document.documentElement)
}

// CSSOMs without cascade layers drop the whole block, including the theme
// metadata needed for hydration. Use the same capability for text and CSSOM.
export function getCSSLayer() {
  if (
    typeof document !== 'undefined' &&
    (typeof CSSLayerBlockRule === 'undefined' ||
      typeof CSS === 'undefined' ||
      !CSS.supports?.('color', 'revert-layer'))
  )
    return ''
  return process.env.THESTRALUI_CSS_LAYER || 'thestralui'
}

export function createRuntimeSheet(nonce: string) {
  if (typeof document === 'undefined' || !document.head) return null
  const styleTag = document.createElement('style')
  styleTag.id = '_thestralui-styles'
  if (nonce) {
    styleTag.nonce = nonce
  }
  const rootSheet = document.head.appendChild(styleTag).sheet
  const layer = getCSSLayer()
  if (rootSheet && layer) {
    const index = rootSheet.insertRule(`@layer ${layer} {}`, rootSheet.cssRules.length)
    const layerRule = rootSheet.cssRules[index]
    if ('cssRules' in layerRule && 'insertRule' in layerRule)
      return layerRule as CSSGroupingRule
  }
  return rootSheet
}

export function writeFontStyle(name: string, fontVars: string[]) {
  if (typeof document === 'undefined') return
  const styleElement: HTMLStyleElement =
    document.querySelector(`style[${FONT_DATA_ATTRIBUTE_NAME}="${name}"]`) ||
    document.createElement('style')
  const layer = getCSSLayer()
  const rule = `:root .font_${name} {${fontVars.join(';')}}`
  styleElement.innerText = layer ? `@layer ${layer} {${rule}}` : rule
  styleElement.setAttribute(FONT_DATA_ATTRIBUTE_NAME, name)
  document.head.appendChild(styleElement)
}
