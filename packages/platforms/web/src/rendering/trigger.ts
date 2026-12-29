export function canFocusTrigger(el: NonNullable<ParentNode['parentElement']>) {
  if (el.closest('[inert],[hidden],:disabled')) return false
  // Expanded, non-collapsible triggers use aria-disabled to indicate
  // that they cannot be collapsed, but remain keyboard destinations.
  if (
    el.getAttribute('aria-disabled') === 'true' &&
    el.getAttribute('aria-expanded') !== 'true'
  )
    return false
  return (
    el.checkVisibility?.({ visibilityProperty: true }) ??
    el.ownerDocument.defaultView?.getComputedStyle(el).display !== 'none'
  )
}
