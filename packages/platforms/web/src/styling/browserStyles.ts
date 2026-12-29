'use client'

import { FONT_DATA_ATTRIBUTE_NAME, THEME_CLASSNAME_PREFIX } from './attributes'

const currentDocument = (): HTMLTemplateElement['ownerDocument'] | undefined =>
  typeof document === 'undefined' ? undefined : document

// Keep the live owner lookup with the browser host. The marker can be
// imported without capturing a document during server rendering.
export function withDocumentOwner<T extends object>(
  marker: T & { owner?: typeof currentDocument }
): T & { owner: typeof currentDocument } {
  marker.owner = currentDocument
  return marker as T & { owner: typeof currentDocument }
}

export const hasDocument = () => !!currentDocument()

// Callers capture the selected state in their cleanup. Releasing a provider
// must work even if a different document has since become active.
export function perDocument<T extends object>(create: () => T) {
  const documents = new WeakMap<ParentNode, T>()
  let fallback: T
  return () => {
    const doc = currentDocument()
    if (!doc) return (fallback ??= create())
    let state = documents.get(doc)
    if (!state) documents.set(doc, (state = create()))
    return state
  }
}

// Keep CSSOM operations out of the server's per-request rule store and font parser.
export function getDocumentSheets() {
  return currentDocument()?.styleSheets || []
}

export function getRootStyle() {
  const doc = currentDocument()
  if (!doc || typeof getComputedStyle !== 'function') return null
  return getComputedStyle(doc.documentElement)
}

// CSSOMs without cascade layers drop the whole block, including the theme
// metadata needed for hydration. Use the same capability for text and CSSOM.
export function getCSSLayer() {
  const layer = process.env.THESTRALUI_CSS_LAYER
  if (!layer) return ''
  if (
    typeof document !== 'undefined' &&
    (typeof CSSLayerBlockRule === 'undefined' ||
      typeof CSS === 'undefined' ||
      !CSS.supports?.('color', 'revert-layer'))
  )
    return ''
  return layer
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
  styleElement.innerText = `:root .font_${name} {${fontVars.join(';')}}`
  styleElement.setAttribute(FONT_DATA_ATTRIBUTE_NAME, name)
  document.head.appendChild(styleElement)
}

// A provider only releases classes it installed. A host page can also own
// a pre-existing class and several React roots can share the same document.
type ThemeTarget = { classList: DOMTokenList }
const claims = new WeakMap<
  ThemeTarget,
  Map<string, { count: number; installed: boolean }>
>()
export function claimThemeClass(
  theme: string,
  marker?: HTMLTemplateElement,
  placement?: 'html' | 'body'
) {
  const doc = marker?.ownerDocument ?? currentDocument()
  if (!doc) return () => {}
  const target = placement === 'html' ? doc.documentElement : doc.body
  const name = THEME_CLASSNAME_PREFIX + theme
  let classes = claims.get(target)
  if (!classes) claims.set(target, (classes = new Map()))
  const entry = classes.get(name) ?? {
    count: 0,
    installed: !target.classList.contains(name),
  }
  classes.set(name, entry)
  entry.count++
  target.classList.add(name)
  return () => {
    if (--entry.count) return
    classes.delete(name)
    if (entry.installed) target.classList.remove(name)
  }
}

export function writeThemeOverride(css: string, nonce: string) {
  const doc = currentDocument()
  if (!doc) return
  const style = doc.createElement('style')
  if (nonce) style.nonce = nonce
  style.textContent = css
  return doc.head.appendChild(style)
}
