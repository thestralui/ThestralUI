export type Sort = { column: string; direction: 'ascending' | 'descending' }
export type ColumnSpec<T> = {
  id: string
  header: string
  text: (row: T) => string
  compare?: (a: T, b: T) => number
  sortable?: boolean
  width?: number
  pin?: 'start' | 'end'
  align?: 'start' | 'center' | 'end'
}
export type TableRow<T> = { id: string; data: T; disabled: boolean }
export const selectorWidth = 52

export function uniqueRows<T>(
  data: readonly T[],
  getId: (row: T) => string,
  disabled?: (row: T) => boolean,
  strict = true
) {
  const ids = new Set<string>()
  const rows: TableRow<T>[] = []
  for (const item of data) {
    const id = getId(item)
    if (!id || ids.has(id)) {
      if (strict) throw new Error('DataTable needs unique nonempty row IDs: ' + id)
      continue
    }
    ids.add(id)
    rows.push({ id, data: item, disabled: !!disabled?.(item) })
  }
  return { rows, ids }
}

export function columnLayout<
  C extends { id: string; width?: number; pin?: 'start' | 'end' },
>(columns: readonly C[], selection: boolean, strict = true) {
  const ids = new Set<string>()
  const ordered = columns.filter((c) => {
    if (!c.id || ids.has(c.id)) {
      if (strict) throw new Error('DataTable needs unique nonempty column IDs: ' + c.id)
      return false
    }
    ids.add(c.id)
    return true
  })
  const start = ordered.filter((c) => c.pin === 'start')
  const center = ordered.filter((c) => !c.pin)
  const end = ordered.filter((c) => c.pin === 'end')
  const width = (c: C) =>
    c.width && Number.isFinite(c.width) && c.width > 0 ? c.width : 144
  const offsets = new Map<string, number>()
  let leading = selection ? selectorWidth : 0
  let trailing = 0
  for (const c of start) {
    offsets.set(c.id, leading)
    leading += width(c)
  }
  for (const c of [...end].reverse()) {
    offsets.set(c.id, trailing)
    trailing += width(c)
  }
  return {
    start,
    center,
    end,
    columns: [...start, ...center, ...end],
    width,
    offsets,
    leading,
    trailing,
  }
}

export function canSort<T>(column: ColumnSpec<T>) {
  return column.sortable ?? !!column.compare
}

export function sortedRows<T>(
  rows: TableRow<T>[],
  columns: readonly ColumnSpec<T>[],
  sort: Sort | null,
  locale?: string
) {
  if (!sort) return rows
  const column = columns.find((c) => c.id === sort.column)
  if (!column || !canSort(column)) return rows
  let collator: Intl.Collator | undefined
  if (!column.compare) {
    try {
      collator = new Intl.Collator(locale, { numeric: true })
    } catch {
      if (typeof Intl !== 'undefined' && Intl.Collator)
        collator = new Intl.Collator(undefined, { numeric: true })
    }
  }
  const sign = sort.direction === 'ascending' ? 1 : -1
  return rows.slice().sort(({ data: a }, { data: b }) => {
    if (column.compare) return sign * column.compare(a, b)
    const x = column.text(a),
      y = column.text(b)
    return sign * (collator ? collator.compare(x, y) : x === y ? 0 : x < y ? -1 : 1)
  })
}

export type TableValue = string | string[] | null
export function cleanSelection(value: TableValue, ids?: ReadonlySet<string>): TableValue {
  if (!Array.isArray(value)) return value && ids && !ids.has(value) ? null : value
  const selected = Array.from(new Set(value)).filter((id) => !ids || ids.has(id))
  return selected.length === value.length ? value : selected
}

export function togglePage(selected: string[], page: string[]) {
  const included = new Set(selected)
  const visible = new Set(page)
  return page.every((id) => included.has(id))
    ? selected.filter((id) => !visible.has(id))
    : [...selected, ...page.filter((id) => !included.has(id))]
}
