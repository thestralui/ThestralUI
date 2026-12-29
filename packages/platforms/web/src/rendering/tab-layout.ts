type Host = NonNullable<React.ComponentRef<'div'>['parentElement']>

export function restoreTabFocus(host: unknown) {
  const doc = (host as Host).ownerDocument
  return (id: string) => {
    if (doc.activeElement === doc.body) doc.getElementById(id)?.focus()
  }
}

export function observeTabLayout(
  host: unknown,
  subscribed: boolean,
  emit: (layout: { x: number; y: number; width: number; height: number }) => void
) {
  const element = host as Host
  const list = element.closest<Host>('[role="tablist"]') ?? element.parentElement
  if (!list) return
  function updateTriggerSize() {
    if (!list) return
    const origin = list.getBoundingClientRect()
    const rect = element.getBoundingClientRect()
    const next = element.getClientRects().length
      ? {
          width: rect.width,
          height: rect.height,
          x: rect.left - origin.left,
          y: rect.top - origin.top,
        }
      : {
          width: element.offsetWidth,
          height: element.offsetHeight,
          x: element.offsetLeft,
          y: element.offsetTop,
        }
    emit(next)
  }
  updateTriggerSize()
  const view = list.ownerDocument.defaultView!
  const observer = new view.ResizeObserver(updateTriggerSize)
  observer.observe(element)
  if (!subscribed) return () => observer.disconnect()
  observer.observe(list)
  const positions = new view.MutationObserver(updateTriggerSize)
  positions.observe(list, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'style'],
  })
  // Sticky tabs move in the viewport without changing their layout box.
  const doc = list.ownerDocument
  doc.addEventListener('scroll', updateTriggerSize, true)
  list.addEventListener('transitionend', updateTriggerSize)
  list.addEventListener('animationend', updateTriggerSize)
  return () => {
    doc.removeEventListener('scroll', updateTriggerSize, true)
    list.removeEventListener('transitionend', updateTriggerSize)
    list.removeEventListener('animationend', updateTriggerSize)
    positions.disconnect()
    observer.disconnect()
  }
}
