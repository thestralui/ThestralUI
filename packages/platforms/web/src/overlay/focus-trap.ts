// Recovery waits for a complete browser focus transition, including removal
// of the active control. Pointer selection inside the panel takes precedence.
export function trapFocus<Host extends ParentNode>(
  container: Host,
  lastFocused: { current: Host | null },
  recoverOnEnable: boolean,
  owns: (scope: Host, node: Host | null) => boolean,
  read: () => Host | null,
  hidden: (node: Host) => boolean,
  recoverFocus: () => void
): () => void {
  const doc = container.ownerDocument!
  const view = doc.defaultView!

  let frame: number | undefined
  let selecting = false

  function recover() {
    if (frame !== undefined || selecting) return
    frame = view.requestAnimationFrame(() => {
      frame = undefined
      if (!selecting) recoverFocus()
    })
  }

  function handleFocusIn() {
    const target = read()
    if (owns(container, target)) lastFocused.current = target
    else recover()
  }

  function handleFocusOut(event: FocusEvent) {
    if (!owns(container, event.relatedTarget as Host | null)) recover()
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
      !owns(container, previous) ||
      (records.some((record) => record.target.contains(previous)) && hidden(previous))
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

export function suppressFocus(
  container: ParentNode,
  read: () => HTMLOrSVGElement | null
): () => void {
  const doc = container.ownerDocument!
  const blur = () => {
    const current = read()
    if (current && current !== doc.body) current.blur?.()
  }
  blur()
  doc.addEventListener('focusin', blur, true)
  return () => doc.removeEventListener('focusin', blur, true)
}
