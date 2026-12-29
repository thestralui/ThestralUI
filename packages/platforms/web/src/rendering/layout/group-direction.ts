// A composed ref can detach and reattach the same host during a single
// React commit. Keep its subscription through the commit so this does not
// force a synchronous style calculation on every render.
export function createRowDirectionRef(publish: (rtl: boolean) => void) {
  let current: ReturnType<typeof observe> | undefined
  let attached = false
  return (value: unknown) => {
    attached = !!value
    if (!value) {
      queueMicrotask(() => {
        if (attached) return
        current?.disconnect()
        current = undefined
      })
      return
    }
    if (current?.owns(value)) return
    current?.disconnect()
    current = observe(value, publish)
  }
}

function observe(value: unknown, publish: (rtl: boolean) => void) {
  const view = (value as HTMLDivElement).ownerDocument?.defaultView
  if (!view || !(value instanceof view.HTMLElement)) return
  const row = value
  const parent = row.parentElement
  // Browsers return a live declaration. Reuse it for ancestor style changes
  // such as scroll locks. Some hosts snapshot declarations, so read again
  // when a direction, class, or custom property is added or removed.
  let style = view.getComputedStyle(row)
  const sync = () => publish(style.direction === 'rtl')
  sync()
  const observer = new view.MutationObserver((changes) => {
    if (!row.isConnected) return
    if (
      changes.some(
        ({ attributeName, oldValue, target }) =>
          attributeName !== 'style' ||
          /direction|--/i.test(oldValue || '') ||
          /direction|--/i.test((target as typeof row).style.cssText)
      )
    )
      style = view.getComputedStyle(row)
    sync()
  })
  for (let node: typeof parent = row; node; node = node.parentElement)
    observer.observe(node, {
      attributeFilter: ['dir', 'class', 'style'],
      attributeOldValue: true,
    })
  return {
    owns: (node: unknown) => node === row && row.parentElement === parent,
    disconnect: () => observer.disconnect(),
  }
}
