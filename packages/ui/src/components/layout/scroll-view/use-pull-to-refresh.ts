// Browsers keep their standard page-reload and overscroll behavior.
export function usePullToRefresh(
  _reload?: () => Promise<void>,
  _onRefreshError?: (error: unknown) => void
) {
  return undefined
}
