const focusable =
  'a[href],area[href],button,input,select,textarea,summary,iframe,[contenteditable],[tabindex],audio[controls],video[controls]'

// Overflow clipping hides rendered lines without changing their tab order.
// Inert only the controls fully outside the text box, and keep the author's
// own inert state and tabindex untouched.
export function observeClippedText(node: unknown) {
  const host = node as HTMLElement | null
  if (!host?.childElementCount) return
  const win = host.ownerDocument.defaultView
  if (!win) return
  const suppressed = new Set<HTMLElement>()
  const sync = () => {
    const rect = host.getBoundingClientRect()
    const clipped = new Set<HTMLElement>()
    if (rect.width && rect.height && win.getComputedStyle(host).overflow === 'hidden') {
      for (const node of host.querySelectorAll<HTMLElement>(focusable)) {
        if (node.hasAttribute('inert') && !suppressed.has(node)) continue
        const fragments = Array.from(node.getClientRects()).filter(
          (box) => box.width && box.height
        )
        if (
          fragments.length &&
          !fragments.some(
            (box) =>
              box.left < rect.right &&
              box.right > rect.left &&
              box.top < rect.bottom &&
              box.bottom > rect.top
          )
        )
          clipped.add(node)
      }
    }
    for (const node of suppressed) {
      if (!clipped.has(node)) {
        node.removeAttribute('inert')
        suppressed.delete(node)
      }
    }
    for (const node of clipped) {
      if (suppressed.has(node)) continue
      node.setAttribute('inert', '')
      suppressed.add(node)
    }
  }

  sync()
  const resize = win.ResizeObserver && new win.ResizeObserver(sync)
  resize?.observe(host)
  const changes = new win.MutationObserver(sync)
  changes.observe(host, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['href', 'tabindex', 'contenteditable', 'style', 'class', 'hidden'],
  })
  const fonts = host.ownerDocument.fonts
  fonts?.addEventListener?.('loadingdone', sync)
  return () => {
    changes.disconnect()
    resize?.disconnect()
    fonts?.removeEventListener?.('loadingdone', sync)
    for (const node of suppressed) node.removeAttribute('inert')
  }
}
