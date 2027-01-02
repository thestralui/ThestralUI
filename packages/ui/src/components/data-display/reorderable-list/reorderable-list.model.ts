export function sameOrder(a: readonly string[], b: readonly string[]) {
  return a === b || (a.length === b.length && a.every((key, i) => key === b[i]))
}

export function reconcileOrder(keys: Iterable<string>, preferred: readonly string[]) {
  const rest = new Set(keys)
  const order = preferred.filter((key) => rest.delete(key))
  order.push(...rest)
  return sameOrder(order, preferred) ? preferred : order
}

export function moveItem(order: readonly string[], from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= order.length || to >= order.length)
    return order
  const next = order.slice()
  next.splice(to, 0, next.splice(from, 1)[0])
  return next
}
