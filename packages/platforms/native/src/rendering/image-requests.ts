import type { BridgeOwner } from '@thestralui/contracts/system-ui/controls'

type Downloader = {
  prefetchImage?(url: string, id: number): Promise<boolean>
  abortImagePrefetch?(id: number): void
}
type Prefetch = (url: string, onRequestId?: (id: number) => void) => Promise<boolean>

export function bindImageRequests<
  Host extends { prefetch: Prefetch; abortPrefetch?: (id: number) => void },
>(
  Image: Host,
  RNImage: { prefetch: Prefetch },
  download: () => Downloader | null | undefined,
  owner: BridgeOwner
) {
  const active = new Map<number, () => void>()
  const abort = Image.abortPrefetch?.bind(Image)
  const prefetch = Image.prefetch.bind(Image)

  Image.prefetch = (url, onRequestId) => {
    if (!onRequestId) return abort ? prefetch(url) : RNImage.prefetch(url)
    let request: number | undefined
    let release: (() => void) | undefined
    function started(id: number, cancel: () => void) {
      request = id
      release = owner.track(() => {
        if (active.delete(id)) cancel()
      })
      active.set(id, release)
      onRequestId!(id)
    }
    function complete() {
      if (request == null || active.get(request) !== release) return
      active.delete(request)
      release?.()
    }
    if (abort) {
      return prefetch(url, (id) => started(id, () => abort(id))).finally(complete)
    }
    const bridge = download()
    if (!bridge?.prefetchImage || !bridge.abortImagePrefetch) {
      return Promise.reject(
        new Error('Rebuild the iOS app to enable image cancellation.')
      )
    }
    let id = owner.next(bridge)
    while (active.has(id)) id = owner.next(bridge)
    // An abort inside the callback must reach the bridge that queued the start.
    const result = bridge.prefetchImage(url, id).finally(complete)
    started(id, () => bridge.abortImagePrefetch!(id))
    return result
  }
  Image.abortPrefetch = (id) => {
    const release = active.get(id)
    if (release) release()
    else abort?.(id)
  }
  return Image
}
