type DocumentWindow = NonNullable<
  React.ComponentRef<'span'>['ownerDocument']['defaultView']
>

// The embedding page owns the clock, including when it observes a sandboxed frame.
export const getDocumentWindow = (): DocumentWindow | undefined =>
  typeof window === 'undefined' ? undefined : window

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
  const timer = getDocumentWindow()!.setInterval(() => {
    const href = links.get(doc.location.hash)
    if (href === undefined) return
    view.history.replaceState(null, '', address)
    visit(href)
  }, 100)
  return () => getDocumentWindow()!.clearInterval(timer)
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
