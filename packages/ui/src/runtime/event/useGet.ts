import * as React from 'react'

// useInsertionEffect ensures the ref is updated before any useLayoutEffect
// reads the returned callback — fixes a React 19 timing issue where a
// consumer's useLayoutEffect could fire before this ref update, causing stale
// values. Server rendering does not run insertion effects.

export function useGet<A>(
  currentValue: A,
  initialValue?: any,
  forwardToFunction?: boolean
): () => A {
  const curRef = React.useRef<any>(initialValue ?? currentValue)
  React.useInsertionEffect(() => {
    curRef.current = currentValue
  })

  // Capture the forwarding mode once while always reading the committed value.
  const [get] = React.useState(() =>
    forwardToFunction
      ? (...args: unknown[]) => curRef.current?.apply(null, args)
      : () => curRef.current
  )
  return get
}
