import { createElement, Fragment, type ComponentType, type ReactNode } from 'react'
import type { NativeLayerProps } from './layer'

export function createControlView<Name extends string>(
  controlHost: <Props extends object>(name: Name) => ComponentType<Props> | null,
  selectTriggerHost: <Props extends object>() => ComponentType<Props> | null,
  NativeLayer: (props: NativeLayerProps) => ReactNode
): <Props extends object>(name: Name) => ComponentType<Props> {
  /** Declare the component once. Resolve its native registration when first mounted
   * so importing a barrel does not initialize every unrelated platform integration. */
  return function nativeControlView<Props extends object>(
    name: Name
  ): ComponentType<Props> {
    function LinkedControl(props: Props) {
      // A drawn layer shares its escape responder with portaled descendants.
      // Ordinary application shortcuts still pass directly to the native host.
      if (name === 'CommandScope' && 'layer' in props) {
        return createElement(NativeLayer, props as Props & NativeLayerProps)
      }
      if (name === 'Select' && 'selectTrigger' in props) {
        const { selectTrigger, ...rest } = props
        const Trigger = selectTrigger === true && selectTriggerHost<typeof rest>()
        return Trigger ? createElement(Trigger, rest) : null
      }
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
}
