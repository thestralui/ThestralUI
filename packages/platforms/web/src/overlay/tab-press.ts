type Host = NonNullable<React.ComponentRef<'div'>['parentElement']>
type Target = NonNullable<React.ComponentRef<'div'>['ownerDocument']['activeElement']>

export function disabledTabList(event: unknown) {
  const target = (event as { currentTarget?: Target } | undefined)?.currentTarget
  return target?.closest?.('[role="tablist"]')?.getAttribute('aria-disabled') === 'true'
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
