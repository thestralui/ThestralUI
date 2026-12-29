type Host = NonNullable<React.ComponentRef<'div'>['parentElement']>
type Target = NonNullable<React.ComponentRef<'div'>['ownerDocument']['activeElement']>

export function disabledTabList(event: unknown) {
  const target = (event as { currentTarget?: Target } | undefined)?.currentTarget
  return target?.closest?.('[role="tablist"]')?.getAttribute('aria-disabled') === 'true'
}

function enabledTabs(list: Target) {
  return Array.from(list.querySelectorAll<Host>('[role="tab"]')).filter(
    (tab) =>
      tab.closest('[role="tablist"]') === list &&
      !tab.matches(':disabled,[aria-disabled="true"],[hidden]')
  )
}

export function syncTabStop(host: unknown) {
  const tab = host as Host | null
  const list = tab?.closest('[role="tablist"]')
  if (!list) return
  const tabs = enabledTabs(list)
  const active =
    tabs.find((item) => item.getAttribute('aria-selected') === 'true') ?? tabs[0]
  for (const item of tabs) item.tabIndex = item === active ? 0 : -1
}

export function tabList(current: Target) {
  const list = current.closest('[role="tablist"]')
  if (!list) return
  const vertical = list.getAttribute('aria-orientation') === 'vertical'

  return {
    vertical,
    order(dir?: string) {
      const tabs = enabledTabs(list)
      const index = tabs.findIndex((tab) => tab === current)
      if (!tabs.length) return
      // A disabled item can retain focus. Find its previous enabled sibling in
      // document order before calculating the next stop.
      const preceding =
        index < 0
          ? tabs.filter((tab) => tab.compareDocumentPosition(current) & 4).length
          : index
      const rtl =
        (list.ownerDocument.defaultView?.getComputedStyle(list).direction ?? dir) ===
        'rtl'

      return {
        count: tabs.length,
        index,
        preceding,
        rtl,
        focus: (target: number) => tabs[target].focus(),
      }
    },
  }
}

export function activateTab(
  event: { key: string; currentTarget: Target; target: React.SyntheticEvent['target'] },
  requestSelection: () => void
) {
  // Enter already dispatches a cancelable click for a real anchor.
  if (event.key === 'Enter' && event.currentTarget?.matches?.('a[href]')) return false
  const host = event.currentTarget as Host
  if (host?.isConnected && typeof host.click === 'function') {
    // Both headless and styled tabs map presses to the host click.
    // A nested control owns its own keyboard activation.
    if (event.target !== host) return false
    host.click()
  } else requestSelection()

  return true
}
