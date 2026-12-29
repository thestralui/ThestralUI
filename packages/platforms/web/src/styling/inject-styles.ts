'use client'

interface InjectStylesOptions {
  filePath: string
  css: string
}

function createInjector() {
  const documents = new WeakMap<ParentNode, Map<string, HTMLStyleElement>>()
  return ({ filePath, css }: InjectStylesOptions) => {
    if (typeof document === 'undefined') return
    const doc = document
    let stylesheets = documents.get(doc)
    if (!stylesheets) documents.set(doc, (stylesheets = new Map()))
    let stylesheet = stylesheets.get(filePath)
    if (!stylesheet) {
      stylesheet = doc.createElement('style')
      stylesheet.setAttribute('data-file', filePath)
      stylesheet.setAttribute('type', 'text/css')
      stylesheets.set(filePath, stylesheet)
      doc.head.appendChild(stylesheet)
    }
    stylesheet.textContent = css
  }
}

export const injectStyles = createInjector()
