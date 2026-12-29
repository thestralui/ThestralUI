// The layer can be a slotted child of any HTML tag, including a host in a frame.
type Layer = NonNullable<ParentNode['parentElement']>
type Owner = Layer['ownerDocument']
type Listener = () => void
type State = {
  layers: Map<Layer, number>
  disabled: Set<Layer>
  branches: Set<Layer>
  observers: Set<Listener>
  original: string
}

const documents = new Map<Owner, State>()
// The public count and debug APIs include layers in every mounted frame.
const subscriptions = new Set<Listener>()

function stateFor(doc: Owner) {
  let state = documents.get(doc)
  if (!state) {
    state = {
      layers: new Map(),
      disabled: new Set(),
      branches: new Set(),
      observers: new Set(),
      original: '',
    }
    documents.set(doc, state)
  }
  return state
}

function release(doc: Owner, state: State) {
  if (
    !state.layers.size &&
    !state.disabled.size &&
    !state.branches.size &&
    !state.observers.size
  )
    documents.delete(doc)
}

function notify(state: State) {
  for (const observer of state.observers) observer()
}

export function layerHost(value: unknown): Layer | null {
  return value && typeof value === 'object' && 'getAttribute' in value
    ? (value as Layer)
    : null
}

export function layerOwner(node: Layer | null): Owner | undefined {
  return node?.ownerDocument
}

export function getDismissableLayerCount() {
  let count = 0
  for (const state of documents.values()) count += state.layers.size
  return count
}

export function activeLayers(): Layer[] {
  return Array.from(documents.values()).flatMap((state) => [...state.layers.keys()])
}

export function subscribeToLayerChanges(listener: Listener) {
  subscriptions.add(listener)
  return () => {
    subscriptions.delete(listener)
  }
}

export function observeLayers(doc: Owner, update: Listener) {
  const state = stateFor(doc)
  state.observers.add(update)
  return () => {
    state.observers.delete(update)
    release(doc, state)
  }
}

export function layersAbove(node: Layer | null) {
  const state = node && documents.get(node.ownerDocument)
  if (!state) return 0
  let count = 0
  for (const host of state.layers.keys()) if (host.contains(node)) count++
  return count
}

export function registerLayer(node: Layer, order: number) {
  const doc = node.ownerDocument
  const state = stateFor(doc)
  state.layers.set(node, order)
  notify(state)
  for (const listener of subscriptions) listener()
  return () => {
    state.layers.delete(node)
    notify(state)
    for (const listener of subscriptions) listener()
    release(doc, state)
  }
}

export function registerBranch(node: Layer, branches?: Set<Layer>) {
  const doc = node.ownerDocument
  const targets = branches ?? stateFor(doc).branches
  targets.add(node)
  return () => {
    targets.delete(node)
    const state = documents.get(doc)
    if (state) release(doc, state)
  }
}

export function isBranch(target: Layer, branches?: ReadonlySet<Layer>) {
  const state = documents.get(target.ownerDocument)
  for (const branch of state?.branches ?? []) if (branch.contains(target)) return true
  for (const branch of branches ?? []) if (branch.contains(target)) return true
  return false
}

function ordered(state: State, layers: Iterable<Layer>) {
  return Array.from(layers).sort(
    (a, b) => (state.layers.get(a) ?? 0) - (state.layers.get(b) ?? 0)
  )
}

export function isTopLayer(node: Layer) {
  const state = documents.get(node.ownerDocument)
  return !!state && ordered(state, state.layers.keys()).at(-1) === node
}

export function pointerLayer(
  node: Layer | null
): { highest: Layer; enabled: boolean } | undefined {
  const state = node && documents.get(node.ownerDocument)
  if (!node || !state?.disabled.size) return
  const highest = ordered(state, state.disabled).at(-1)!
  const layers = ordered(state, state.layers.keys())
  return { highest, enabled: layers.indexOf(node) >= layers.indexOf(highest) }
}

// An ancestor of a nested layer must not inert the layer itself.
export function makeInert(node: Layer, highest: Layer) {
  if (node.contains(highest) || node.hasAttribute('inert')) return
  node.setAttribute('inert', '')
  return () => node.removeAttribute('inert')
}

export function disableOutside(node: Layer) {
  const doc = node.ownerDocument
  const state = stateFor(doc)
  if (!state.disabled.size) {
    state.original = doc.body.style.pointerEvents
    doc.body.style.pointerEvents = 'none'
  }
  state.disabled.add(node)
  notify(state)
  return () => {
    state.disabled.delete(node)
    if (!state.disabled.size) doc.body.style.pointerEvents = state.original
    notify(state)
    release(doc, state)
  }
}

export function observePointerLayer(doc: Owner, update: Listener) {
  const release = observeLayers(doc, check)
  let disabled = false
  function check() {
    const previous = disabled
    disabled = !!documents.get(doc)?.disabled.size
    if (previous || disabled) update()
  }
  check()
  return release
}

// Some external modal hosts listen on keyup, after the layer has already closed.
export function consumeEscapeRelease(node: Layer | null) {
  const view = node?.ownerDocument.defaultView
  if (!view || !node?.closest('[aria-modal="true"]')) return
  const clear = () => {
    view.removeEventListener('keyup', release, true)
    view.removeEventListener('keydown', clear, true)
    view.removeEventListener('blur', clear)
  }
  const release = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    clear()
  }
  view.addEventListener('keyup', release, true)
  view.addEventListener('keydown', clear, true)
  view.addEventListener('blur', clear)
}

export function observePointerOutside(
  doc: Owner,
  inside: { current: boolean },
  isCurrent: () => boolean,
  outside: (event: PointerEvent) => void
) {
  const view = doc.defaultView
  if (!view) return
  // The pointerdown that opens a layer has already passed window capture.
  const captured = new WeakSet<PointerEvent>()
  let pending: ((event: MouseEvent) => void) | undefined
  const cancel = () => {
    if (pending) doc.removeEventListener('click', pending)
    pending = undefined
  }
  const capture = (event: PointerEvent) => {
    cancel()
    inside.current = false
    if (isCurrent()) captured.add(event)
  }
  const down = (event: PointerEvent) => {
    if (captured.delete(event) && event.target && !inside.current) {
      // Wait for the matching click on touch. Dragging, scrolling or a
      // long press can cancel the click after pointerdown.
      if (event.pointerType === 'touch') {
        pending = (click) => {
          pending = undefined
          if (click.target === event.target) outside(event)
        }
        doc.addEventListener('click', pending, { once: true })
      } else outside(event)
    }
    inside.current = false
  }
  view.addEventListener('pointerdown', capture, true)
  doc.addEventListener('pointerdown', down)
  doc.addEventListener('pointercancel', cancel, true)
  doc.addEventListener('contextmenu', cancel, true)
  return () => {
    view.removeEventListener('pointerdown', capture, true)
    doc.removeEventListener('pointerdown', down)
    doc.removeEventListener('pointercancel', cancel, true)
    doc.removeEventListener('contextmenu', cancel, true)
    cancel()
  }
}

export function observeFocusOutside(
  node: Layer,
  inside: { current: boolean },
  outside: (event: FocusEvent) => void
) {
  const doc = node.ownerDocument
  const focus = (event: FocusEvent) => {
    // Browser focus fixup may land on the containing native dialog.
    if (event.target && !inside.current && !(event.target as Layer).contains(node))
      outside(event)
  }
  doc.addEventListener('focusin', focus)
  return () => doc.removeEventListener('focusin', focus)
}

export function dispatchDiscrete<E extends CustomEvent>(
  flush: (dispatch: () => void) => void,
  target: E['target'],
  event: E
) {
  if (target) flush(() => target.dispatchEvent(event))
}
