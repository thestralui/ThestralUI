import type { Ref } from 'react'

// A template identifies a position and its owner document without adding a
// layout box, a focusable stop, or an accessibility tree node.
export function DocumentMarker({ ref }: { ref: Ref<HTMLTemplateElement> }) {
  return <template ref={ref} />
}
