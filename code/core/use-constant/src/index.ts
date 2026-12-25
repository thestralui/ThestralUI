'use client'

import * as React from 'react'

// StrictMode can invoke the same state initializer twice. Preserve one
// initialization per mount, including for undefined or function values.
function initializeOnce<T>(fn: () => T) {
  let result: { value: T } | undefined
  return () => (result ??= { value: fn() }).value
}

export function useConstant<T>(fn: () => T): T {
  const [value] = React.useState<T>(initializeOnce(fn))
  return value
}
