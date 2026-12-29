// Read on every page request so the OS preference can change between clicks.
export function prefersReducedMotion(node: React.ComponentRef<'span'>): boolean {
  const host = node.ownerDocument.defaultView
  return host?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}
