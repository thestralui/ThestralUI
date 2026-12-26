type Modal = {
  id: string
  parent: string | null
  zIndex: number
}

type ModalState = {
  modals: Modal[]
  isolated: Set<Element>
  observer: MutationObserver
}

const documents = new WeakMap<Document, ModalState>()
const owners = new WeakMap<Element, string>()

export function setModalOwner(host: HTMLElement, owner: string) {
  const doc = host.ownerDocument
  let branch: Element = host
  while (branch.parentElement && branch.parentElement !== doc.body) {
    branch = branch.parentElement
  }
  owners.set(branch, owner)
  const state = documents.get(doc)
  if (state) update(doc, state)
  return () => {
    owners.delete(branch)
    const current = documents.get(doc)
    if (current) update(doc, current)
  }
}

const announcements =
  '[aria-live="polite"],[aria-live="assertive"],[role="status"],[role="alert"],[role="log"]'

function update(doc: Document, state: ModalState) {
  // Child layout effects can run before their parent's. Always prefer a nested
  // modal over its ancestor, then use the paint order among independent modals.
  const parents = new Set(state.modals.map((modal) => modal.parent))
  let top: Modal | undefined
  for (const modal of state.modals) {
    if (!parents.has(modal.id) && (!top || modal.zIndex >= top.zIndex)) top = modal
  }

  const isolate = new Set<Element>()
  function collect(root: Element) {
    for (const node of root.children) {
      if (owners.get(node) === top?.id || node.matches(announcements)) continue
      if (node.querySelector(announcements)) collect(node)
      else isolate.add(node)
    }
  }
  if (top) collect(doc.body)
  for (const node of state.isolated) {
    if (!isolate.has(node)) {
      node.removeAttribute('inert')
      state.isolated.delete(node)
    }
  }
  for (const node of isolate) {
    // Don't claim an inert attribute authored by the application.
    if (!node.hasAttribute('inert')) {
      node.setAttribute('inert', '')
      state.isolated.add(node)
    }
  }
}

export function registerModal(doc: Document, modal: Modal) {
  let state = documents.get(doc)
  if (!state) {
    const observer = new MutationObserver(() => {
      const current = documents.get(doc)
      if (current) update(doc, current)
    })
    state = { modals: [], isolated: new Set(), observer }
    documents.set(doc, state)
    // Portals, including ones owned by the active modal, can mount after it.
    observer.observe(doc.body, {
      childList: true,
      subtree: true,
      attributeFilter: ['role', 'aria-live'],
    })
  }
  const current = state
  current.modals.push(modal)
  update(doc, current)
  return () => {
    current.modals.splice(current.modals.indexOf(modal), 1)
    update(doc, current)
    if (!current.modals.length) {
      current.observer.disconnect()
      documents.delete(doc)
    }
  }
}
