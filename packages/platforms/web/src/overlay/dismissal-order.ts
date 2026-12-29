// A sheet and a dismissable can come from independent bundles. Allocate
// during render so a child effect cannot claim an earlier order than its
// parent. The rendered document owns the active set, including in portals.
const sequence = Symbol.for('thestralui.dismissal.sequence')
const layers = Symbol.for('thestralui.dismissal.layers')
type LayerDocument = Document & { [layers]?: Set<number>; [sequence]?: number }

export function nextDismissalOrder(owner?: LayerDocument | null): number {
  if (process.env.THESTRALUI_TARGET === 'native') return 0
  const { document: renderingDocument } = globalThis
  const doc: LayerDocument | undefined = owner ?? renderingDocument
  if (!doc) return 0
  return (doc[sequence] = (doc[sequence] ?? 0) + 1)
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
