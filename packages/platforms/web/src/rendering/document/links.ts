import { getBrowserWindow } from '../../environment/browserMedia'
export function isWebAddress(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export function resolveDocumentLink(href: string, base: string) {
  return new URL(href, base)
}
export function documentRequest() {
  return new AbortController()
}
export function isDocumentHost(node: unknown): node is React.ComponentRef<'span'> {
  const host = getBrowserWindow()
  return !!host && node instanceof host.HTMLElement
}
