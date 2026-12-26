// from radix
// https://raw.githubusercontent.com/radix-ui/primitives/main/packages/react/compose-refs/src/composeRefs.tsx

import * as React from 'react'
import type { PossibleRef } from './refTypes'
import type { ReactNode, Ref } from 'react'

/**
 * Set a given ref to a given value
 * This utility takes care of different types of refs: callback refs and RefObject(s)
 */
export function setRef<T>(ref: PossibleRef<T>, value: T) {
  attachRef(ref, value)
}

function attachRef<T>(ref: PossibleRef<T>, value: T) {
  if (typeof ref === 'function') {
    return ref(value)
  } else if (ref) {
    ;(ref as React.MutableRefObject<T>).current = value
  }
}

/**
 * A utility to compose multiple refs together
 * Accepts callback refs and RefObject(s)
 */
export function composeRefs<T>(...refs: PossibleRef<T>[]) {
  return (node: T) => {
    const cleanups = refs.map((ref) => attachRef(ref, node))
    if (cleanups.some((cleanup) => typeof cleanup === 'function')) {
      // When a callback returns a disposer React skips the null callback
      // for the entire composed ref. Detach ordinary refs ourselves.
      return () => {
        cleanups.forEach((cleanup, index) => {
          if (typeof cleanup === 'function') cleanup()
          else setRef<T | null>(refs[index], null)
        })
      }
    }
  }
}

export type RefProp<RefType> = {
  ref?: Ref<RefType>
}

export type RefComponent<RefType, Props extends object> = ((
  props: Props & RefProp<RefType>
) => ReactNode) & {
  displayName?: string
  propTypes?: any
}

export function createRefComponent<RefType, Props extends object>(
  render: (props: Props, ref: Ref<RefType> | undefined) => ReactNode
): RefComponent<RefType, Props> {
  function RefComponent(props: Props & RefProp<RefType>) {
    const { ref, ...rest } = props
    return render(rest as Props, ref)
  }

  RefComponent.displayName = render.name

  return RefComponent as RefComponent<RefType, Props>
}
