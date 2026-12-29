export const cloneAnimationValue = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(cloneAnimationValue)
  }

  if (value && typeof value === 'object') {
    const next: Record<string, unknown> = {}
    for (const key in value as Record<string, unknown>) {
      next[key] = cloneAnimationValue((value as Record<string, unknown>)[key])
    }
    return next
  }

  return value
}
