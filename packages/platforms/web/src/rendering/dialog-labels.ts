type Host = NonNullable<ParentNode['parentElement']>

export function hasDialogTitle(host: unknown, id: string) {
  const node = host as Host | null
  return !!(
    node?.ownerDocument?.getElementById(id) ||
    node?.getAttribute?.('aria-label') ||
    node?.getAttribute?.('aria-labelledby')
  )
}

// Dialog allows an explicit opt-out. AlertDialog requires an association.
export function descriptionPresent(host: unknown, expected?: string) {
  const node = host as Host | null
  const id = node?.getAttribute?.('aria-describedby')
  return id ? !!node?.ownerDocument.getElementById(expected ?? id) : !!expected
}
