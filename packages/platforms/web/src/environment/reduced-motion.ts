// Read on every page request so the OS preference can change between clicks.
export function prefersReducedMotion(
  host: HTMLDivElement['ownerDocument']['defaultView']
): boolean {
  return host?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}
