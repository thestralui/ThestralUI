import { Children, isValidElement, type ReactNode } from 'react'

type LabelPart = {
  children?: ReactNode
  'aria-hidden'?: boolean
  accessibilityElementsHidden?: boolean
  onPress?: unknown
  onLongPress?: unknown
}

/** A text-only host must not silently drop icons, images or interactive children. */
export function controlLabel(node: ReactNode, disclosure = false): string | undefined {
  let label = ''
  let supported = true
  function read(part: ReactNode) {
    if (!supported || part == null || typeof part === 'boolean') return
    if (typeof part === 'string' || typeof part === 'number') {
      label += part
    } else if (isValidElement<LabelPart>(part)) {
      const { props } = part
      const type = part.type as { displayName?: string; name?: string }
      if (props.onPress || props.onLongPress) {
        supported = false
      } else if (
        disclosure &&
        (props['aria-hidden'] ||
          props.accessibilityElementsHidden ||
          /^Chevron(Down|Up|Left|Right)$/.test(type.displayName ?? type.name ?? ''))
      ) {
        // The system disclosure indicator replaces a decorative chevron.
        return
      } else if (props.children != null) {
        read(props.children)
      } else {
        supported = false
      }
    } else if (
      Array.isArray(part) ||
      (typeof part === 'object' && Symbol.iterator in part)
    ) {
      Children.forEach(part, read)
    } else {
      supported = false
    }
  }
  read(node)
  return supported && label.trim() ? label : undefined
}
