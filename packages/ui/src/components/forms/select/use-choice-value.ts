import { useState } from 'react'
import type { Value } from '../../control.types'

/** Keep the owner's key across a reload, but submit only the currently legal
 * value. Changing the available options or bounds is never a user edit. */
export function useChoiceValue<T>(
  props: Value<T>,
  fallback: T,
  resolve: (value: T) => T
) {
  const [local, setLocal] = useState(() =>
    props.defaultValue === undefined ? fallback : props.defaultValue
  )
  return {
    value: resolve(props.value === undefined ? local : props.value),
    onValueChange(next: T) {
      if (props.value === undefined) setLocal(() => next)
      props.onValueChange?.(next)
    },
  }
}
