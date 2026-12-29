// Layering delegates outside interaction and scroll locking to the browser. Native passes through.
export interface Layers<Host = unknown> {
  observeOutside(
    layer: Host,
    branches: ReadonlySet<Host>,
    listener: (kind: 'pointer' | 'focus', target: Host) => void
  ): () => void
  lockScroll(layer: Host): () => void
  registerDismissal(order: number): () => void
  ownsDismissal(order: number): boolean
}
