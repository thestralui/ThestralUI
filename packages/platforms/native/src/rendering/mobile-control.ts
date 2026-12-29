import { createElement, memo, type ComponentType } from 'react'
// React Native exposes its controls through lazy getters. Loading a utility
// from this entry must not initialize unrelated native view managers. Resolve
// each control only at render time or when a caller requests one of its APIs.
type StaticKey<T> = T extends unknown ? keyof T : never

export function mobileControl<T extends ComponentType<any>>(
  load: () => T,
  statics: StaticKey<T>[] = []
): T {
  const Control = memo(function MobileControl(props) {
    // React 19 forwards the ref with the other props. Keep function styles
    // intact and leave the imperative handle on the original native child.
    return createElement(load(), props)
  })
  for (const key of statics) {
    Object.defineProperty(Control, key, {
      enumerable: true,
      get: () => Reflect.get(load(), key),
    })
  }
  return Control as unknown as T
}
