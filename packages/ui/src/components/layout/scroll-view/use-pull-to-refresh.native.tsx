import { NativeRefreshControl } from '../../../runtime/ports/refresh-control'
import { useCallback, useRef, useState } from 'react'
export function createPullToRefresh(
  getControl: () => React.ComponentProps<typeof NativeRefreshControl>['host']
) {
  return function usePullToRefresh(
    reload?: () => Promise<void>,
    onRefreshError?: (error: unknown) => void
  ) {
    const running = useRef(false)
    const [refreshing, update] = useState(false)
    const onRefresh = useCallback(async () => {
      if (!reload || running.current) return
      running.current = true
      update(true)
      try {
        await reload()
      } catch (error) {
        onRefreshError?.(error)
      } finally {
        running.current = false
        update(false)
      }
    }, [reload, onRefreshError])
    return reload ? (
      <NativeRefreshControl
        host={getControl()}
        refreshing={refreshing}
        onRefresh={onRefresh}
      />
    ) : undefined
  }
}
