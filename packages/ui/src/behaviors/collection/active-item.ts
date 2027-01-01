import { useMemo, useState } from 'react'
import { useIsomorphicLayoutEffect } from '../../runtime/environment'

export type ActiveItem = { id: string; disabled?: boolean }

/** Track identity, even when filtering or reordering changes every offset. */
export function useActiveItem(
  items: readonly ActiveItem[],
  initial?: string,
  ancestor?: (id: string) => string | undefined
) {
  const [cursor, setCursor] = useState({ id: initial, index: 0 })
  const indices = useMemo(() => new Map(items.map((item, i) => [item.id, i])), [items])
  const enabled = (i: number) => !!items[i] && !items[i].disabled
  const find = (start: number, step: 1 | -1) => {
    for (let i = start; i >= 0 && i < items.length; i += step) if (enabled(i)) return i
    return -1
  }
  let index = indices.get(cursor.id ?? '') ?? -1
  if (index < 0 && cursor.id && ancestor)
    index = indices.get(ancestor(cursor.id) ?? '') ?? -1
  if (!enabled(index)) {
    const origin = Math.min(index < 0 ? cursor.index : index, items.length - 1)
    index = -1
    for (let n = 0; n < items.length; n++) {
      if (enabled(origin + n)) {
        index = origin + n
        break
      }
      if (enabled(origin - n)) {
        index = origin - n
        break
      }
    }
  }
  const id = items[index]?.id
  useIsomorphicLayoutEffect(() => {
    if (id !== undefined && (id !== cursor.id || index !== cursor.index))
      setCursor({ id, index })
  }, [id, index, cursor])
  function activate(i: number) {
    if (enabled(i)) setCursor({ id: items[i].id, index: i })
  }
  return {
    id,
    index,
    activate,
    move(step: 1 | -1) {
      activate(find(index + step, step))
    },
    first() {
      activate(find(0, 1))
    },
    last() {
      activate(find(items.length - 1, -1))
    },
    chunk(step: 1 | -1) {
      const start = Math.min(items.length - 1, Math.max(0, index + 50 * step))
      const target = find(start, step)
      activate(target < 0 ? find(start, step === 1 ? -1 : 1) : target)
    },
  }
}
