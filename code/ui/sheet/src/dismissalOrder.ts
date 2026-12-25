// Shared with @thestralui/dismissable. Each document owns its active orders,
// while allocation happens during render, before child effects can run.
const sequence = Symbol.for('thestralui.dismissal.sequence')
const layers = Symbol.for('thestralui.dismissal.layers')
type LayerDocument = Document & { [layers]?: Set<number> }

export function nextDismissalOrder(): number {
  const scope = globalThis as typeof globalThis & { [sequence]?: number }
  return (scope[sequence] = (scope[sequence] ?? 0) + 1)
}

export function registerDismissal(doc: LayerDocument, order: number): () => void {
  const active = (doc[layers] ??= new Set())
  active.add(order)
  return () => {
    active.delete(order)
    if (!active.size) delete doc[layers]
  }
}

export function ownsDismissal(doc: LayerDocument, order: number): boolean {
  const active = doc[layers]
  return !!active && order === Math.max(...active)
}
