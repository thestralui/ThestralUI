import { createFrontendViews } from '../environment/component-host'
import { ImageLoader } from './dom'

type LoadImage = (uri: string, headers: Record<string, string>) => Promise<Blob>
export function createImageRequests(loader: () => LoadImage | undefined) {
  type Dimensions = { width: number; height: number }
  type Success = (width: number, height: number) => void
  type Failure = (error: unknown) => void

  function getSize(uri: string): Promise<Dimensions>
  function getSize(uri: string, success: Success, failure?: Failure): void
  function getSize(uri: string, success?: Success, failure?: Failure) {
    return readSize(uri, {}, success, failure)
  }

  function getSizeWithHeaders(
    uri: string,
    headers: Record<string, string>
  ): Promise<Dimensions>
  function getSizeWithHeaders(
    uri: string,
    headers: Record<string, string>,
    success: Success,
    failure?: Failure
  ): void
  function getSizeWithHeaders(
    uri: string,
    headers: Record<string, string>,
    success?: Success,
    failure?: Failure
  ) {
    return readSize(uri, headers, success, failure)
  }

  function readSize(
    uri: string,
    headers: Record<string, string>,
    success?: Success,
    failure?: Failure
  ) {
    const size = measure(uri, headers)
    if (!success) return size
    void size.then(
      ({ width, height }) => success(width, height),
      (error) => failure?.(error)
    )
  }

  async function measure(
    uri: string,
    headers: Record<string, string>
  ): Promise<Dimensions> {
    if (!uri || !createFrontendViews('host').view()) {
      throw new Error('Image measurement requires a URL and a browser')
    }
    // An img cannot send custom headers. The application owns authenticated
    // requests, while ImageLoader owns decoding and measuring the bytes.
    let objectURL: string | undefined
    if (Object.keys(headers).length) {
      const load = loader()
      if (!load)
        throw new Error('Configure settings.loadImageWithHeaders to send image headers')
      objectURL = URL.createObjectURL(await load(uri, headers))
    }
    try {
      return await new Promise<Dimensions>((resolve, reject) => {
        ImageLoader.getSize(
          objectURL ?? uri,
          (width, height) => resolve({ width, height }),
          () => reject(new Error('Unable to measure image'))
        )
      })
    } finally {
      if (objectURL) URL.revokeObjectURL(objectURL)
    }
  }

  // Only report successful prefetches while we retain their decoded images.
  // Browsers do not expose their HTTP cache to queryCache.
  const images = new Map<string, HTMLImageElement>()
  const pending = new Map<number, () => void>()
  function prefetch(url: string, onRequestId?: (id: number) => void) {
    if (!url || !createFrontendViews('host').view()) return Promise.resolve(false)
    if (images.has(url)) return Promise.resolve(true)
    return new Promise<boolean>((resolve) => {
      const finish = (image?: HTMLImageElement) => {
        if (!pending.delete(id)) return
        ImageLoader.abort(id)
        if (image) {
          images.set(url, image)
          if (images.size > 32) images.delete(images.keys().next().value!)
        }
        resolve(!!image)
      }
      const id = ImageLoader.load(
        url,
        ({ nativeEvent }: { nativeEvent: Event }) =>
          finish(nativeEvent.target as HTMLImageElement),
        () => finish()
      )
      pending.set(id, () => finish())
      onRequestId?.(id)
    })
  }

  return {
    getSize,
    getSizeWithHeaders,
    prefetch,
    abortPrefetch: (id: number) => pending.get(id)?.(),
    prefetchWithMetadata: (url: string) => prefetch(url),
    async queryCache(urls: string[]) {
      return Object.fromEntries(
        urls.filter((url) => images.has(url)).map((url) => [url, 'memory' as const])
      )
    },
  }
}
