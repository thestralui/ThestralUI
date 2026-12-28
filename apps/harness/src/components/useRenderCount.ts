import { useState } from 'react'

// Observe render attempts without scheduling another render of the measured control.
export function useRenderCount() {
  const [observe] = useState(() => {
    let attempts = 0
    return () => ++attempts
  })
  return observe()
}
