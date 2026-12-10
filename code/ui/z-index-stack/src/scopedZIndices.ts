// this stacks horizontally - just based on which mounted last within a stacking context
export const ZIndicesByContext: Record<number, Map<string, number>> = {}

export function registerScopedZIndex(layer: number, id: string, value: number) {
  const entries = (ZIndicesByContext[layer] ||= new Map())
  entries.set(id, value)
  return () => {
    entries.delete(id)
    if (!entries.size) delete ZIndicesByContext[layer]
  }
}
