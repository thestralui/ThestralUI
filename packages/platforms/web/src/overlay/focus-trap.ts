// Recovery waits for a complete browser focus transition, including removal
// of the active control. Pointer selection inside the panel takes precedence.
function trapFocus(
  container: FocusHost,
  lastFocused: FocusRef,
  recoverOnEnable: boolean
) {
  const doc = container.ownerDocument
  const view = doc.defaultView!

  let frame: number | undefined
  let selecting = false

  function recover() {
    if (frame !== undefined || selecting) return
    frame = view.requestAnimationFrame(() => {
      frame = undefined
      if (selecting || !isActiveScope(container, true)) return
      const current = activeElement(doc)
      if (ownsFocus(container, current) && !isHidden(current)) return
      const previous = lastFocused.current
      if (ownsFocus(container, previous) && !isHidden(previous)) {
        focus(previous)
        if (ownsFocus(container, activeElement(doc))) return
      }
      focusFirst(container)
    })
  }

  function handleFocusIn() {
    const target = activeElement(doc)
    if (ownsFocus(container, target)) lastFocused.current = target
    else recover()
  }

  function handleFocusOut(event: FocusEvent) {
    if (!ownsFocus(container, event.relatedTarget as FocusHost | null)) recover()
  }

  function startSelection(event: PointerEvent) {
    selecting = event.composedPath().includes(container)
  }

  function endSelection() {
    selecting = false
  }

  const observer = new view.MutationObserver((records) => {
    const previous = lastFocused.current
    if (!previous) return
    // Ignore style churn in unrelated parts of an animating panel.
    if (
      !ownsFocus(container, previous) ||
      (records.some((record) => record.target.contains(previous)) && isHidden(previous))
    )
      recover()
  })
  observer.observe(container, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['disabled', 'hidden', 'inert', 'style', 'class'],
  })
  function listen<Key extends keyof DocumentEventMap>(
    type: Key,
    listener: (event: DocumentEventMap[Key]) => void,
    capture = false
  ) {
    doc.addEventListener(type, listener, capture)
    return () => doc.removeEventListener(type, listener, capture)
  }
  const listeners = [
    listen('pointerdown', startSelection, true),
    listen('pointerup', endSelection, true),
    listen('pointercancel', endSelection, true),
    listen('focusin', handleFocusIn),
    listen('focusout', handleFocusOut),
  ]
  if (recoverOnEnable) recover()

  return () => {
    if (frame !== undefined) view.cancelAnimationFrame(frame)
    observer.disconnect()
    for (const remove of listeners) remove()
  }
}

function suppressFocus(doc: FocusDocument) {
  const blur = () => {
    const current = activeElement(doc)
    if (current && current !== doc.body) current.blur?.()
  }
  blur()
  doc.addEventListener('focusin', blur, true)
  return () => doc.removeEventListener('focusin', blur, true)
}

// Scope ancestry can cross React portals, but each browsing context owns its trap.
type FocusHost = NonNullable<ParentNode['parentElement']>
type FocusDocument = FocusHost['ownerDocument']
type FocusRef = { current: FocusHost | null }
type Scope = {
  container: FocusHost
  trapped: boolean
  ancestors: readonly FocusRef[]
}

const scopes = new WeakMap<FocusDocument, Scope[]>()

export function registerScope(
  entry: Scope,
  lastFocused: FocusRef,
  noFocus: boolean,
  recoverOnEnable: boolean
) {
  const { container, trapped } = entry
  const doc = container.ownerDocument
  if (noFocus) return suppressFocus(doc)
  const entries = scopes.get(doc) ?? []
  scopes.set(doc, entries)
  // Child layout effects run before their parent on a simultaneous mount.
  const index = entries.findIndex((scope) => !ownsFocus(container, scope.container))
  entries.splice(index < 0 ? entries.length : index, 0, entry)
  const release = trapped ? trapFocus(container, lastFocused, recoverOnEnable) : undefined
  return () => {
    release?.()
    entries.splice(entries.indexOf(entry), 1)
    if (!entries.length) scopes.delete(doc)
  }
}

export function rememberFocus(container: FocusHost, opener: FocusHost | null) {
  const doc = container.ownerDocument
  const previous = opener?.ownerDocument === doc ? opener : activeElement(doc)
  return () => {
    const focused = activeElement(doc)
    if (
      previous?.isConnected &&
      (!focused || focused === doc.body || contains(container, focused))
    ) {
      focus(previous)
    }
  }
}

export function hasVisibleFocus(
  container: FocusHost,
  current: FocusHost | null
): current is FocusHost {
  return contains(container, current) && !isHidden(current)
}

export function enterScope(
  container: FocusHost,
  previous: FocusHost | null,
  last: FocusRef
) {
  // Keep an explicit focus choice made during the delay.
  const doc = container.ownerDocument
  const focused = activeElement(doc)
  if (focused !== previous && focused !== doc.body) return
  focusFirst(container)
  last.current = activeElement(doc)
}

export function observeTab(container: FocusHost, trapped: boolean, loop: boolean) {
  const handleKeyDown = (event: KeyboardEvent) => {
    if (
      event.key !== 'Tab' ||
      event.ctrlKey ||
      event.metaKey ||
      event.defaultPrevented ||
      !isActiveScope(container)
    )
      return
    const focused = activeElement(container.ownerDocument)
    const candidates = getTabbableCandidates(container)
    const first = candidates[0]
    const last = candidates[candidates.length - 1]
    if (!first || !last) {
      if (trapped) event.preventDefault()
    } else if (focused === (event.shiftKey ? first : last)) {
      event.preventDefault()
      // Native keyboard traversal reveals its destination. Match it when wrapping.
      if (loop) focus(event.shiftKey ? last : first, true, false)
    }
  }
  container.addEventListener('keydown', handleKeyDown, true)
  return () => container.removeEventListener('keydown', handleKeyDown, true)
}

// Before the containing ref attaches, capture the opener in the active document.
// After attachment follow the host, including portals into other windows.
export function scopeDocument(
  container: FocusHost | null,
  current: () => FocusDocument | undefined
): FocusDocument | undefined {
  return container?.ownerDocument ?? current()
}

export function activeElement(doc: FocusDocument) {
  let node = doc.activeElement
  while (node?.shadowRoot?.activeElement) node = node.shadowRoot.activeElement
  return node as FocusHost | null
}

function parent(node: FocusHost): FocusHost | null {
  return (
    node.assignedSlot ??
    node.parentElement ??
    ((node.getRootNode() as ShadowRoot).host as FocusHost | undefined) ??
    null
  )
}

function contains(container: FocusHost, node: FocusHost | null): node is FocusHost {
  if (!node?.getRootNode) return false
  for (let current: FocusHost | null = node; current; current = parent(current)) {
    if (current === container) return true
  }
  return false
}

function isHidden(node: FocusHost) {
  const view = node.ownerDocument.defaultView
  if (
    !view ||
    node.matches(':disabled') ||
    view.getComputedStyle(node).visibility === 'hidden'
  )
    return true
  for (let current: FocusHost | null = node; current; current = parent(current)) {
    if (
      current.inert ||
      current.hidden ||
      view.getComputedStyle(current).display === 'none'
    )
      return true
  }
  return false
}

function getTabbableCandidates(container: FocusHost) {
  const nodes: FocusHost[] = []
  const radios = new Map<
    ReturnType<ParentNode['getRootNode']>,
    Map<string, HTMLInputElement>
  >()
  function visit(children: ArrayLike<ParentNode['children'][number]>) {
    for (let i = 0; i < children.length; i++) {
      const node = children[i] as FocusHost
      if (node.inert || node.hidden) continue
      if (
        node.tabIndex >= 0 &&
        !node.matches('input[type="hidden"]') &&
        !isHidden(node)
      ) {
        if (node.matches('input[type="radio"][name]')) {
          const radio = node as HTMLInputElement
          const owner = radio.form ?? radio.getRootNode()
          let groups = radios.get(owner)
          if (!groups) {
            groups = new Map()
            radios.set(owner, groups)
          }
          if (radio.checked || !groups.has(radio.name)) groups.set(radio.name, radio)
        }
        nodes.push(node)
      }
      const assigned =
        node.tagName === 'SLOT' ? (node as HTMLSlotElement).assignedElements() : null
      visit(assigned?.length ? assigned : (node.shadowRoot ?? node).children)
    }
  }
  visit((container.shadowRoot ?? container).children)
  if (!radios.size) return nodes
  return nodes.filter((node) => {
    const input = node as HTMLInputElement
    if (input.type !== 'radio' || !input.name || input.checked) return true
    return radios.get(input.form ?? input.getRootNode())?.get(input.name) === input
  })
}

function focusFirst(container: FocusHost) {
  const doc = container.ownerDocument
  const previous = activeElement(doc)
  for (const candidate of getTabbableCandidates(container)) {
    focus(candidate, true)
    const focused = activeElement(doc)
    if (focused === candidate || focused !== previous) return
  }

  // display:contents has no focusable box. Prefer the dialog frame, then
  // a visible content box, and leave any authored tab order intact.
  const frame =
    container.querySelector<FocusHost>('[role="dialog"], [role="alertdialog"]') ??
    Array.from(container.querySelectorAll<FocusHost>('*')).find(
      (node) =>
        !isHidden(node) && doc.defaultView?.getComputedStyle(node).display !== 'contents'
    ) ??
    container
  if (!frame.hasAttribute('tabindex')) {
    frame.tabIndex = -1
    frame.addEventListener(
      'blur',
      () => {
        if (frame.tabIndex === -1) frame.removeAttribute('tabindex')
      },
      { once: true }
    )
  }
  focus(frame)
}

function focus(element: FocusHost, select = false, preventScroll = true) {
  const previous = activeElement(element.ownerDocument)
  element.focus?.({ preventScroll })
  if (
    select &&
    element !== previous &&
    element.tagName === 'INPUT' &&
    element === activeElement(element.ownerDocument)
  ) {
    ;(element as HTMLInputElement).select()
  }
}

// A React portal keeps its parent scope even though it leaves the DOM
// subtree. Only active descendants in the same document share the trap.
function ownsFocus(container: FocusHost, node: FocusHost | null): node is FocusHost {
  if (contains(container, node)) return true
  return (
    scopes
      .get(container.ownerDocument)
      ?.some(
        (scope) =>
          scope.container.isConnected &&
          scope.ancestors.some((owner) => owner.current === container) &&
          contains(scope.container, node)
      ) ?? false
  )
}

export function isActiveScope(container: FocusHost, trapping = false) {
  return (
    scopes
      .get(container.ownerDocument)
      ?.find(
        (scope) =>
          (!trapping || scope.trapped) &&
          scope.container.isConnected &&
          !isHidden(scope.container)
      )?.container === container
  )
}
