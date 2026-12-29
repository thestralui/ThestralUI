import type { ReactNode, ReactPortal } from 'react'

type PortalHost = HTMLElement

type Modal = {
  id: string
  parent: string | null
  zIndex: number
}

type ModalState = {
  modals: Set<Modal>
  isolated: Set<Element>
  observer: MutationObserver
}

const documents = new WeakMap<Document, ModalState>()
const owners = new WeakMap<Element, string>()

function setModalOwner(host: PortalHost, owner: string) {
  const doc = host.ownerDocument
  let branch: Element = host
  while (branch.parentElement && branch.parentElement !== doc.body) {
    branch = branch.parentElement
  }
  owners.set(branch, owner)
  update(doc)
  return () => {
    owners.delete(branch)
    update(doc)
  }
}

const announcements =
  '[aria-live="polite"],[aria-live="assertive"],[role="status"],[role="alert"],[role="log"]'

function update(doc: Document) {
  const state = documents.get(doc)
  if (!state) return
  // Child layout effects can run before their parent's. Always prefer a nested
  // modal over its ancestor, then use the paint order among independent modals.
  const parents = new Set(Array.from(state.modals, (modal) => modal.parent))
  let top: Modal | undefined
  for (const modal of state.modals) {
    if (!parents.has(modal.id) && (!top || modal.zIndex >= top.zIndex)) top = modal
  }

  const { isolated } = state
  const isolate = new Set<Element>()
  function collect(root: Element) {
    for (const node of root.children) {
      if (owners.get(node) === top?.id || node.matches(announcements)) continue
      if (node.querySelector(announcements)) collect(node)
      else isolate.add(node)
    }
  }
  if (top) collect(doc.body)
  for (const node of isolated) {
    if (isolate.has(node)) continue
    node.removeAttribute('inert')
    isolated.delete(node)
  }
  for (const node of isolate) {
    // Don't claim an inert attribute authored by the application.
    if (!node.hasAttribute('inert')) {
      node.setAttribute('inert', '')
      isolated.add(node)
    }
  }
}

export function registerModal(destination: PortalHost, modal: Modal) {
  const doc = destination.ownerDocument
  let state = documents.get(doc)
  if (!state) {
    const Observer = doc.defaultView?.MutationObserver ?? MutationObserver
    const observer = new Observer(() => update(doc))
    state = { modals: new Set(), isolated: new Set(), observer }
    documents.set(doc, state)
    // Portals, including ones owned by the active modal, can mount after it.
    observer.observe(doc.body, {
      childList: true,
      subtree: true,
      attributeFilter: ['role', 'aria-live'],
    })
  }
  const { modals, observer } = state
  modals.add(modal)
  update(doc)
  return () => {
    modals.delete(modal)
    update(doc)
    if (!modals.size) {
      observer.disconnect()
      documents.delete(doc)
    }
  }
}

export function initialDestination(
  doc: PortalHost['ownerDocument'] | undefined
): PortalHost | null {
  return doc?.body ?? null
}

export function observeDestination(
  source: HTMLTemplateElement,
  nested: boolean,
  publish: (destination: PortalHost) => void
) {
  const doc = source.ownerDocument
  const resolve = () => {
    const modal = doc.defaultView?.CSS?.supports?.('selector(dialog:modal)')
      ? 'dialog:modal'
      : 'dialog[open]'
    const dialog =
      source.closest<PortalHost>(modal) ??
      Array.from(doc.querySelectorAll<PortalHost>(modal)).at(-1)
    // Keep external modal content inside its focus boundary. Our own
    // dialogs already share an owner across independent portal branches.
    const externalModal =
      !nested &&
      source.closest<PortalHost>('[aria-modal="true"]:not([aria-hidden="true"])')
    const fullscreen = doc.fullscreenElement as PortalHost | null
    publish(dialog ?? (externalModal || fullscreen) ?? doc.body)
  }
  resolve()
  doc.addEventListener('fullscreenchange', resolve)
  doc.addEventListener('toggle', resolve, true)
  return () => {
    doc.removeEventListener('fullscreenchange', resolve)
    doc.removeEventListener('toggle', resolve, true)
  }
}

export function bindPortalHost(
  host: HTMLSpanElement,
  owner: string | null,
  hidden: boolean | undefined,
  customInset: boolean
) {
  if (hidden) host.setAttribute('aria-hidden', 'true')
  else host.removeAttribute('aria-hidden')
  const releaseOwner = owner ? setModalOwner(host, owner) : undefined
  const view = host.ownerDocument.defaultView
  const viewport = view?.visualViewport
  if (!view || !viewport || customInset) return releaseOwner
  const update = () => {
    const { offsetTop, offsetLeft, width, height } = viewport
    const right = Math.max(0, view.innerWidth - width - offsetLeft)
    const bottom = Math.max(0, view.innerHeight - height - offsetTop)
    host.style.inset = [offsetTop, right, bottom, offsetLeft]
      .map((value) => value + 'px')
      .join(' ')
  }
  update()
  viewport.addEventListener('resize', update)
  viewport.addEventListener('scroll', update)
  return () => {
    viewport.removeEventListener('resize', update)
    viewport.removeEventListener('scroll', update)
    releaseOwner?.()
  }
}

export function renderPortalItem(
  render: (children: ReactNode, host: PortalHost) => ReactPortal,
  children: ReactNode,
  host: PortalHost | undefined,
  root: boolean
): ReactPortal | null {
  if (!host?.isConnected) return null
  return render(children, root ? rootDestination(host) : host)
}

// Named hosts are layout slots. A root host, however, must escape a local
// containing block or clipping ancestor so a fixed overlay can use the page.
function rootDestination(host: PortalHost) {
  const { ownerDocument: doc } = host
  const view = doc.defaultView
  if (!view) return host
  for (
    let parent = host.parentElement;
    parent && parent !== doc.body;
    parent = parent.parentElement
  ) {
    const style = view.getComputedStyle(parent)
    if (
      (style.transform && style.transform !== 'none') ||
      (style.filter && style.filter !== 'none') ||
      /hidden|clip/.test(style.overflow + style.overflowX + style.overflowY) ||
      /paint|layout|strict|content/.test(style.contain)
    )
      return doc.body
  }
  return host
}
