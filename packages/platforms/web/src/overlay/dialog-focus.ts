type Host = NonNullable<ParentNode['parentElement']>

export function focusLeftDialog(current: unknown, next: unknown) {
  const host = current as Host | null
  const view = host?.ownerDocument?.defaultView
  return (
    !!view &&
    host instanceof view.HTMLElement &&
    next instanceof view.Node &&
    !host.contains(next)
  )
}
export function containsDialogTrigger(trigger: unknown, target: unknown) {
  const view = (trigger as Host | null)?.ownerDocument?.defaultView
  return (
    !!target &&
    !!view &&
    trigger instanceof view.HTMLElement &&
    trigger.contains(target as ReturnType<Host['getRootNode']>)
  )
}
export function returnDialogFocus(host: unknown) {
  const trigger = host as Host
  if (!trigger.closest?.('[inert]')) {
    trigger.focus()
    return
  }
  // A nested modal can still isolate the opener during this close commit.
  const doc = trigger.ownerDocument
  const previous = doc.activeElement
  queueMicrotask(() => {
    if (
      trigger.isConnected &&
      !trigger.closest('[inert]') &&
      (doc.activeElement === previous || doc.activeElement === doc.body)
    )
      trigger.focus()
  })
}
