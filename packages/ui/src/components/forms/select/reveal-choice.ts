import type { RefObject } from 'react'
import type { ScrollView } from '../../layout/scroll-view'

export function revealChoice(
  list: RefObject<ScrollView | null>,
  { y, height }: { y: number; height: number }
) {
  // A browser can measure the selected child before attaching its parent's ref.
  const offset = Math.max(0, y - height * 2)
  queueMicrotask(() => list.current?.scrollTo({ y: offset, animated: false }))
}
