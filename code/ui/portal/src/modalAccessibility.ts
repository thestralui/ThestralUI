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

function update(doc: Document, state: ModalState) {
  // Child layout effects can run before their parent's. Always prefer a nested
  // modal over its ancestor, then use the paint order among independent modals.
  const parents = new Set(state.modals.map((modal) => modal.parent))
  let top: Modal | undefined
  for (const modal of state.modals) {
    if (!parents.has(modal.id) && (!top || modal.zIndex >= top.zIndex)) top = modal
  }

  for (const node of state.isolated) {
    if (!top || node.parentElement !== doc.body || owners.get(node) === top.id) {
      node.removeAttribute('inert')
      state.isolated.delete(node)
    }
  }

  if (top) {
    for (const node of doc.body.children) {
      if (owners.get(node) !== top.id && !node.hasAttribute('inert')) {
        node.setAttribute('inert', '')
        state.isolated.add(node)
      }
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
    observer.observe(doc.body, { childList: true })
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
