// Keep a compact web control centered in its 24px press target. A spare
// half pixel on each vertical edge keeps rounding from handing the last
// row of the target to an adjacent label.
export function compactTarget(side: number) {
  if (side >= 24) return
  const extra = 24 - side
  return { inlineInset: extra / 2, blockInset: (extra + 1) / 2, blockSpace: extra + 1 }
}
