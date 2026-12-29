import type { Anchor } from './interaction-types'

// tracks trigger elements for multi-trigger tooltip/popover patterns.
// when multiple triggers share a single floating element (scoped pattern),
// this lets useHover check if the cursor moved to a sibling trigger
// and suppress the close.

export class PopupTriggerMap {
  private map = new Map<string, Anchor>()
  private elements = new Set<Anchor>()

  add(id: string, element: Anchor) {
    const prev = this.map.get(id)
    if (prev) {
      this.elements.delete(prev)
    }
    this.map.set(id, element)
    this.elements.add(element)
  }

  delete(id: string) {
    const el = this.map.get(id)
    if (el) {
      this.elements.delete(el)
      this.map.delete(id)
    }
  }

  hasElement(element: Anchor): boolean {
    return this.elements.has(element)
  }
}
