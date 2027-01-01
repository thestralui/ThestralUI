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

type FrameSource = { srcDoc: string } | { src: string; release?: () => void }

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
  response: Response,
  signal: AbortSignal
): Promise<FrameSource> {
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
  return documentHTMLSource(html, signal, address)
}

// srcdoc is a TrustedHTML sink. Keep the browser's sandbox and origin for
// link handling without installing a policy or branding caller HTML as safe.
export function documentHTMLSource(
  html: string,
  signal: AbortSignal,
  address?: string
): FrameSource | Promise<FrameSource> {
  const view = getDocumentWindow()
  if (!view || (!('trustedTypes' in view) && !address)) return { srcDoc: html }
  const base = address ?? view.document.baseURI
  return import('./base-rewrite').then(async ({ resolveDocumentBase }) => {
    const content = await resolveDocumentBase(html, base)
    if (!('trustedTypes' in view)) return { srcDoc: content }
    signal.throwIfAborted()
    const src = view.URL.createObjectURL(
      new view.Blob([content], { type: 'text/html;charset=utf-8' })
    )
    // The sandbox belongs to the iframe, not to the object URL. Retire the
    // same-origin URL as soon as the document loads or the request is cancelled.
    let active = true
    const release = () => {
      if (!active) return
      active = false
      signal.removeEventListener('abort', release)
      view.URL.revokeObjectURL(src)
    }
    signal.addEventListener('abort', release, { once: true })
    return { src, release }
  })
}
