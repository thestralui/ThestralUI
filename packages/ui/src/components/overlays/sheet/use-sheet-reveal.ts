'use client'

import { useInsertionEffect, useState } from 'react'

// A handoff skips animation for one render, even if the parent stays open.
// Only committed renders advance the history, including repeated values.
export function useSheetReveal(hidden: boolean | undefined, open: boolean | undefined) {
  const [history] = useState(() => {
    let wasHidden = hidden
    return {
      read: () => wasHidden,
      commit(next: boolean | undefined) {
        wasHidden = next
      },
    }
  })
  const revealed = Boolean(history.read() && !hidden && open)
  useInsertionEffect(() => {
    history.commit(hidden)
  })
  return revealed
}
