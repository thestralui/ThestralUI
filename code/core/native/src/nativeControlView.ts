import type { NativeControl } from '@thestralui/constants'
import { createElement, Fragment, type ComponentType, type ReactNode } from 'react'
import { controlHost } from './controlHost'

/** Declare the component once. Resolve its native registration when first mounted
 * so importing a barrel does not initialize every unrelated platform integration. */
export function nativeControlView<Props extends object = any>(
  name: NativeControl
): ComponentType<Props> {
  function LinkedControl(props: Props) {
    const Host = controlHost<Props>(name)
    if (Host) return createElement(Host, props)
    // The missing manager has already been reported. A material is only
    // decoration, so a production build can still render its contents.
    if ((name === 'Glass' || name === 'GlassGroup') && 'children' in props)
      return createElement(Fragment, null, props.children as ReactNode)
    return null
  }
  LinkedControl.displayName = name
  return LinkedControl
}
