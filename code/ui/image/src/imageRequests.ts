import { ImageLoader } from '@thestralui/react-native-web-internals'
import type { ImageStatics } from './types'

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
  const size = new Promise<Dimensions>((resolve, reject) => {
    if (Object.keys(headers).length) {
      reject(new Error('Browser image elements do not support custom request headers'))
      return
    }
    if (!uri || typeof window === 'undefined') {
      reject(new Error('Image measurement requires a URL and a browser'))
      return
    }
    ImageLoader.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      () => reject(new Error('Unable to measure image'))
    )
  })
  if (!success) return size
  void size.then(
    ({ width, height }) => success(width, height),
    (error) => failure?.(error)
  )
}

// Only report successful prefetches while we retain their decoded images.
// Browsers do not expose their HTTP cache to queryCache.
const images = new Map<string, HTMLImageElement>()
const pending = new Map<number, () => void>()
function prefetch(url: string, onRequestId?: (id: number) => void) {
  if (!url || typeof window === 'undefined') return Promise.resolve(false)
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

export const imageRequests: ImageStatics = {
  getSize,
  getSizeWithHeaders,
  prefetch,
  abortPrefetch: (id) => pending.get(id)?.(),
  prefetchWithMetadata: (url) => prefetch(url),
  async queryCache(urls) {
    return Object.fromEntries(
      urls.filter((url) => images.has(url)).map((url) => [url, 'memory' as const])
    )
  },
}
