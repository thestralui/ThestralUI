// Layering delegates outside interaction and scroll locking to the browser. Native passes through.
export interface Layers<Host = unknown, Owner = unknown> {
  observeOutside(
    layer: Host,
    branches: ReadonlySet<Host>,
    listener: (kind: 'pointer' | 'focus', target: Host) => void
  ): () => void
  lockScroll(start: Host, end: Host): void | (() => void)
  nextDismissalOrder(owner?: Owner | null): number
  registerDismissal(owner: Owner, order: number): () => void
  ownsDismissal(owner: Owner, order: number): boolean
}
