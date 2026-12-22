import type { NativeControl } from '@thestralui/constants'
import { createElement, type ComponentType } from 'react'
import { controlHost } from './controlHost'

/** Declare the component once. Resolve its native registration when first mounted
 * so importing a barrel does not initialize every unrelated platform integration. */
export function nativeControlView<Props extends object = any>(
  name: NativeControl
): ComponentType<Props> {
  function LinkedControl(props: Props) {
    const Host = controlHost<Props>(name)
    return Host ? createElement(Host, props) : null
  }
  LinkedControl.displayName = name
  return LinkedControl
}
