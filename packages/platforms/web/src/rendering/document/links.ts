import { getDocumentWindow } from './response'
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
  const host = getDocumentWindow()
  return !!host && node instanceof host.HTMLElement
}

const browserPolicyHeaders = [
  'content-disposition',
  'content-security-policy',
  'content-security-policy-report-only',
  'cross-origin-embedder-policy',
  'cross-origin-opener-policy',
  'document-policy',
  'permissions-policy',
  'referrer-policy',
  'x-frame-options',
]

/** WebKit does not expose a same-origin iframe's HTTP status in navigation timing. */
export async function documentFrameSource(
  url: string,
  response: Response
): Promise<{ src: string } | { srcDoc: string }> {
  if (!response.ok) throw new Error('Document request failed')
  const address = response.url || url
  const type = response.headers.get('content-type') ?? ''
  if (
    new URL(address).origin !== new URL(url).origin ||
    type.split(';')[0].trim().toLowerCase() !== 'text/html' ||
    browserPolicyHeaders.some((header) => response.headers.has(header))
  ) {
    // Let the browser apply the original response policies or its native viewer.
    await response.body?.cancel()
    return { src: address }
  }
  const charset = /charset\s*=\s*["']?([^;"'\s]+)/i.exec(type)?.[1]
  const html = new TextDecoder(charset).decode(await response.arrayBuffer())
  const { resolveDocumentBase } = await import('./base-rewrite')
  return { srcDoc: await resolveDocumentBase(html, address) }
}
