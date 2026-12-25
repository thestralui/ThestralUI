'use client'

// via radix-ui

import * as React from 'react'

export function usePrevious<T>(value: T): T {
  // Keep the previous distinct value across repeated renders. Only a committed
  // update may advance the history, including when callers pass fresh objects.
  const [history] = React.useState(() => {
    let current = value
    let previous = value
    return {
      read(next: T) {
        return next === current ? previous : current
      },
      commit(next: T) {
        if (next !== current) {
          previous = current
          current = next
        }
      },
    }
  })
  const previous = history.read(value)
  React.useInsertionEffect(() => {
    history.commit(value)
  }, [history, value])
  return previous
}
