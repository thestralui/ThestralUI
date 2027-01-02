export type WheelOption = {
  value: string
  label: string
  disabled?: boolean
  testID?: string
}

export function enabledRow(rows: readonly WheelOption[], start: number, step: number) {
  for (let i = start; i >= 0 && i < rows.length; i += step) {
    if (!rows[i].disabled) return i
  }
  return -1
}

export function snapRow(
  rows: readonly WheelOption[],
  position: number,
  forward: boolean
) {
  const row = Math.max(0, Math.min(rows.length - 1, position))
  const before = enabledRow(rows, Math.floor(row), -1)
  const after = enabledRow(rows, Math.ceil(row), 1)
  if (before < 0) return after
  if (after < 0) return before
  const midpoint = (before + after) / 2
  return row > midpoint || (row === midpoint && forward) ? after : before
}

export function findPrefix(
  rows: readonly WheelOption[],
  start: number,
  text: string,
  locale?: string
) {
  let collator: Intl.Collator | undefined
  if (typeof Intl !== 'undefined' && Intl.Collator) {
    try {
      collator = new Intl.Collator(locale, { usage: 'search', sensitivity: 'base' })
    } catch {
      // Use case-insensitive literal matching for unsupported tags or partial Intl.
    }
  }
  for (let i = 0; i < rows.length; i++) {
    const index = (start + i) % rows.length
    const row = rows[index]
    if (row.disabled) continue
    const prefix = row.label.slice(0, text.length)
    if (
      collator
        ? !collator.compare(prefix, text)
        : prefix.toLowerCase() === text.toLowerCase()
    )
      return index
  }
  return -1
}
