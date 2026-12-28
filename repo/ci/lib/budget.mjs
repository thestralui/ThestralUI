export function requireMetric(value) {
  if (!Number.isFinite(value) || value < 0) throw Error(`Invalid budget metric: ${value}`)
}

export function exceedsBudget(actual, limit) {
  requireMetric(actual)
  requireMetric(limit)
  return actual > limit
}
