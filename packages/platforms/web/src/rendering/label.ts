type Control = NonNullable<HTMLLabelElement['parentElement']>
export function observeLabel(
  ref: { readonly current: HTMLLabelElement | null },
  controlRef: { current: Control | null },
  htmlFor: string,
  id: string
) {
  const captionElement = ref.current
  const view = captionElement?.ownerDocument.defaultView
  if (!captionElement || !view) return
  const root = captionElement.getRootNode() as
    | HTMLLabelElement['ownerDocument']
    | ShadowRoot
  let owned: Control | null = null
  function detach() {
    if (!owned) return
    const rest = owned
      .getAttribute('aria-labelledby')
      ?.split(/\s+/)
      .filter((token) => token && token !== id)
    if (rest?.length) owned.setAttribute('aria-labelledby', rest.join(' '))
    else owned.removeAttribute('aria-labelledby')
    owned = null
  }
  function associate() {
    const caption = ref.current
    const forId = caption?.getAttribute('for') ?? htmlFor
    const owner = caption ? root.getElementById(forId) : null
    const target = owner?.hasAttribute('data-slider-root')
      ? owner.querySelector<Control>('[role="slider"]:not([aria-disabled="true"])')
      : owner
    if (target !== owned) detach()
    controlRef.current = target
    if (!target || !caption) return
    // The platform already joins native labels. An injected IDREF would
    // silence a second label or override the control's own aria-label.
    if (
      target.hasAttribute('aria-label') ||
      (caption.control === target &&
        'labels' in target &&
        (target as HTMLInputElement).labels &&
        (target as HTMLInputElement).labels!.length > 1)
    ) {
      detach()
      return
    }
    const ids = target.getAttribute('aria-labelledby')?.split(/\s+/).filter(Boolean) ?? []
    if (!ids.includes(id)) {
      let index = 0
      for (const token of ids) {
        const other = root.getElementById(token)
        if (
          other?.getAttribute('for') !== forId ||
          !(other.compareDocumentPosition(caption) & caption.DOCUMENT_POSITION_FOLLOWING)
        )
          break
        index++
      }
      ids.splice(index, 0, id)
      target.setAttribute('aria-labelledby', ids.join(' '))
      owned = target
    }
  }
  associate()
  const observer = new view.MutationObserver(associate)
  observer.observe(root, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['id', 'for', 'aria-disabled', 'aria-label', 'aria-labelledby'],
  })
  return () => {
    observer.disconnect()
    detach()
    controlRef.current = null
  }
}
export function disableLabel(caption: Control) {
  const prevent = (event: Event) => event.preventDefault()
  caption.addEventListener('click', prevent)
  return () => caption.removeEventListener('click', prevent)
}
