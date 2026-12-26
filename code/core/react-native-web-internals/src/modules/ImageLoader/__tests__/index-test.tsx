import { expect, test, vi } from 'vitest'
import { ImageLoader } from '..'

test('image errors reach the callback with the original event and image until abort', () => {
  const image = document.createElement('img')
  const error = vi.fn(() => false)
  vi.stubGlobal('Image', function () {
    return image
  })
  try {
    const id = ImageLoader.load('/invalid', vi.fn(), error)
    const event = new Event('error')
    image.dispatchEvent(event)
    expect(error).toHaveBeenCalledWith(event)
    expect(error.mock.contexts[0]).toBe(image)
    ImageLoader.abort(id)
    image.dispatchEvent(event)
    expect(error).toHaveBeenCalledTimes(1)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('a missing image constructor reports an asynchronous error', async () => {
  vi.stubGlobal('Image', undefined)
  try {
    const error = vi.fn()
    const load = vi.fn()
    ImageLoader.load('/invalid', load, error)
    expect(error).not.toHaveBeenCalled()
    await Promise.resolve()
    expect(error).toHaveBeenCalledWith(expect.any(Error))
    expect(load).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
  }
})
