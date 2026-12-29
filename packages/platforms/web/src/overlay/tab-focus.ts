type Host = NonNullable<React.ComponentRef<'div'>['parentElement']>
type Target = NonNullable<React.ComponentRef<'div'>['ownerDocument']['activeElement']>

function enabledTabs(list: Target) {
  return [
    ...list.querySelectorAll<Host>(
      '[role=tab]:not(:disabled,[aria-disabled=true],[hidden])'
    ),
  ].filter((tab) => tab.closest('[role=tablist]') === list)
}

export function syncTabStop(host: unknown) {
  const tab = host as Host | null
  const list = tab?.closest('[role=tablist]')
  if (!list) return
  const tabs = enabledTabs(list)
  const active = tabs.find((item) => item.matches('[aria-selected=true]')) ?? tabs[0]
  for (const item of tabs) item.tabIndex = item === active ? 0 : -1
}

export function focusTab(
  event: React.KeyboardEvent,
  dir: string | undefined,
  action: (vertical: boolean) => 'Home' | 'End' | -1 | 0 | 1
) {
  const current = event.currentTarget
  const list = current.closest('[role=tablist]')
  if (!list) return
  const vertical = list.matches('[aria-orientation=vertical]')
  const step = action(vertical)
  if (!step) return
  const tabs = enabledTabs(list)
  if (!tabs.length) return

  // A disabled tab can retain focus. Use document order so it need not
  // appear in the enabled set, and wrap at the first match in either direction.
  const rtl =
    !vertical &&
    (list.ownerDocument.defaultView?.getComputedStyle(list).direction ?? dir) === 'rtl'
  const backward = step === (rtl ? 1 : -1)
  if (backward || step === 'End') tabs.reverse()
  const target =
    (typeof step === 'number' &&
      tabs.find((item) => item.compareDocumentPosition(current) & (backward ? 4 : 2))) ||
    tabs[0]
  event.preventDefault()
  target.focus()
}
