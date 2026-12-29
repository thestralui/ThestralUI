type Downloader = {
  prefetchImage?(url: string, id: number): Promise<boolean>
  abortImagePrefetch?(id: number): void
}
type Prefetch = (url: string, onRequestId?: (id: number) => void) => Promise<boolean>

export let bindImageRequests: <
  Host extends {
    prefetch: Prefetch
    abortPrefetch?: (id: number) => void
  },
>(
  Image: Host,
  RNImage: {
    prefetch: Prefetch
  },
  download: () => Downloader | null | undefined
) => Host

export function bindDeviceImageRequests(host: {
  bindImageRequests: typeof bindImageRequests
}) {
  ;({ bindImageRequests } = host)
}
