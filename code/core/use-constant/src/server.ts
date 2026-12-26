import * as React from 'react'

// A Server Component renders once per request and has no state dispatcher.
export function useConstant<T>(fn: () => T): T {
  return React.useMemo(() => fn(), [fn])
}
