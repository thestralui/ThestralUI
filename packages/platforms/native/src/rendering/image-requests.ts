// Copies of the entry share one loader across refreshes. Keep the counter on
// that loader, so unloading a bridge also retires its request namespace.
const nextRequest = Symbol.for('thestralui.image.nextRequest')
type Downloader = {
  [nextRequest]?: number
  prefetchImage?(url: string, id: number): Promise<boolean>
  abortImagePrefetch?(id: number): void
}

type Prefetch = (url: string, onRequestId?: (id: number) => void) => Promise<boolean>

export function bindImageRequests<
  Host extends { prefetch: Prefetch; abortPrefetch?: (id: number) => void },
>(
  Image: Host,
  RNImage: { prefetch: Prefetch },
  download: () => Downloader | null | undefined
) {
  if (typeof Image.abortPrefetch === 'function') return Image
  Image.prefetch = (url, onRequestId) => {
    if (!onRequestId) return RNImage.prefetch(url)
    const bridge = download()
    if (!bridge?.prefetchImage || !bridge.abortImagePrefetch) {
      return Promise.reject(
        new Error('Rebuild the iOS app to enable image cancellation.')
      )
    }
    const id = (bridge[nextRequest] ?? 0) + 1
    bridge[nextRequest] = id
    // Queue the start first so even an abort inside the callback reaches it.
    const result = bridge.prefetchImage(url, id)
    onRequestId(id)
    return result
  }
  Image.abortPrefetch = (id) => {
    void download()?.abortImagePrefetch?.(id)
  }
  return Image
}
