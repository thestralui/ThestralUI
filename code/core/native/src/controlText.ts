import { Children, isValidElement, type ReactNode } from 'react'
/** Read the complete authored string, including nested text, fragments and counts. */
export function controlText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (isValidElement<{ children?: ReactNode }>(node))
    return controlText(node.props.children)
  if (
    Array.isArray(node) ||
    (node && typeof node === 'object' && Symbol.iterator in node)
  )
    return Children.toArray(node).map(controlText).join('')
  return ''
}
