type Host = NonNullable<React.ComponentRef<'div'>['parentElement']>

export function inheritedDirection(node: unknown) {
  const view = (node as Host | null)?.ownerDocument?.defaultView
  if (view && node instanceof view.HTMLElement)
    return view.getComputedStyle(node).direction === 'rtl'
}

export function trackWidth(node: unknown) {
  return (node as Host | null)?.offsetWidth
}
