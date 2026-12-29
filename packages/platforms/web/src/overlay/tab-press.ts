type Host = NonNullable<React.ComponentRef<'div'>['parentElement']>
type Target = NonNullable<React.ComponentRef<'div'>['ownerDocument']['activeElement']>

export function tabPressBlocked(web: boolean, event: unknown) {
  const press = event as
    | {
        defaultPrevented?: boolean
        isCanceled?: boolean
        isDefaultPrevented?: () => boolean
        currentTarget?: Target
      }
    | undefined
  return (
    press?.defaultPrevented ||
    press?.isCanceled ||
    press?.isDefaultPrevented?.() ||
    (web &&
      press?.currentTarget?.closest?.('[role=tablist]')?.matches('[aria-disabled=true]'))
  )
}

export function activateTab(event: React.KeyboardEvent, requestSelection: () => void) {
  // Enter already dispatches a cancelable click for a real anchor.
  const host = event.currentTarget as Host
  if (event.key === 'Enter' && host?.matches?.('a[href]')) return
  if (host?.isConnected && typeof host.click === 'function') {
    // Both headless and styled tabs map presses to the host click.
    // A nested control owns its own keyboard activation.
    if (event.target !== host) return
    host.click()
  } else requestSelection()

  event.preventDefault()
}
