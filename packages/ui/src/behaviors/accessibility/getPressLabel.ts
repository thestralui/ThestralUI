import { Fragment, isValidElement, type ReactNode } from 'react'
import { isThestralUIElement } from '../../styling/isThestralUIElement'

// Opaque components can supply or omit text at render time. Leave their label
// to the platform, which has access to the mounted accessibility subtree.
export function getPressLabel(
  node: ReactNode,
  hosts: { Text: unknown; View: unknown } | undefined,
  inline = false
): string | undefined {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number' || typeof node === 'bigint')
    return String(node)
  if (Array.isArray(node)) {
    const pieces: string[] = []
    for (const child of node) {
      const text = getPressLabel(child, hosts, inline)
      if (text === undefined) return
      if (text) pieces.push(text)
    }
    return pieces.join(inline ? '' : ' ')
  }
  if (!isValidElement<Record<string, any>>(node)) return
  const props = node.props
  const style = Array.isArray(props.style)
    ? Object.assign({}, ...props.style.flat(Infinity))
    : props.style
  if (
    props['aria-hidden'] === true ||
    props['aria-hidden'] === 'true' ||
    props.accessibilityElementsHidden ||
    props.importantForAccessibility === 'no-hide-descendants' ||
    props.display === 'none' ||
    style?.display === 'none'
  )
    return ''
  if (props['aria-label'] || props.accessibilityLabel)
    return props['aria-label'] || props.accessibilityLabel
  const config = isThestralUIElement(node) ? node.type.staticConfig : undefined
  if (
    (config && !config.isHOC && !config.Component) ||
    (process.env.THESTRALUI_TARGET === 'native' &&
      config?.isText &&
      Symbol.for('thestralui.forwardsText') in config) ||
    node.type === hosts?.Text ||
    node.type === hosts?.View ||
    node.type === Fragment ||
    (node.type as { $$typeof?: symbol }).$$typeof === Symbol.for('react.context')
  )
    return getPressLabel(
      props.children,
      hosts,
      inline || node.type === hosts?.Text || config?.isText
    )
}

// A parent may infer a name from a caption, but must leave independent
// actions in the accessibility tree. Do not evaluate opaque child components.
export function containsAction(node: ReactNode): boolean {
  if (Array.isArray(node)) return node.some(containsAction)
  if (!isValidElement<Record<string, any>>(node)) return false
  const props = node.props
  if (
    props.accessibilityElementsHidden ||
    props['aria-hidden'] ||
    props.display === 'none'
  )
    return false
  return !!(
    props.onPress ||
    props.onLongPress ||
    props.onValueChange ||
    props.tabIndex === 0 ||
    /^(button|checkbox|switch|tab|radio|combobox|link|slider)$/.test(
      props.role ?? props.accessibilityRole
    ) ||
    containsAction(props.children)
  )
}
