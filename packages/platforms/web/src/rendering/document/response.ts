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

function lacksNavigationStatus(owner: Document) {
  const timing = owner.defaultView?.PerformanceResourceTiming
  return !(timing && 'responseStatus' in timing.prototype)
}

/** WebKit suppresses click and hashchange listeners inside script-disabled documents.
 * A local fragment preserves native link activation. Its host observes only while links exist. */
function observeDocumentLinks(doc: Document, visit: (href: string) => void) {
  const view = doc.defaultView
  const anchors = doc.querySelectorAll<HTMLAnchorElement>('a[href]')
  if (!view || !anchors.length) return () => {}
  const address = doc.URL.split('#', 1)[0]
  const prefix = '#reader-' + Math.random().toString(36).slice(2) + '-'
  const links = new Map<string, string>()
  anchors.forEach((anchor, index) => {
    const hash = prefix + index
    links.set(hash, anchor.getAttribute('href')!)
    anchor.href = address + hash
    anchor.target = '_self'
  })
  const timer = window.setInterval(() => {
    const href = links.get(doc.location.hash)
    if (href === undefined) return
    view.history.replaceState(null, '', address)
    visit(href)
  }, 100)
  return () => window.clearInterval(timer)
}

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

export function needsDocumentRequest(
  container: Pick<HTMLDivElement, 'ownerDocument'>,
  url: string
) {
  const doc = container.ownerDocument
  return new URL(url).origin === doc.location.origin && lacksNavigationStatus(doc)
}
export function hasDocumentError(doc: HTMLIFrameElement['contentDocument']) {
  // Browsers isolate foreign documents and withhold their network status.
  // A readable frame can report HTTP errors and expose individual link visits.
  const timing = doc?.defaultView?.performance?.getEntriesByType?.('navigation')[0] as
    | PerformanceNavigationTiming
    | undefined
  return timing != null && timing.responseStatus >= 400
}
export function followDocumentLinks(
  element: HTMLIFrameElement,
  doc: NonNullable<HTMLIFrameElement['contentDocument']>,
  visit: (href: string) => void
) {
  if (lacksNavigationStatus(element.ownerDocument)) {
    return observeDocumentLinks(doc, visit)
  }
  function follow(event: MouseEvent) {
    const anchor = (event.target as HTMLAnchorElement | null)?.closest?.('a[href]')
    if (
      !anchor ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return
    event.preventDefault()
    visit(anchor.getAttribute('href')!)
  }
  doc.addEventListener('click', follow)
  return () => doc.removeEventListener('click', follow)
}
