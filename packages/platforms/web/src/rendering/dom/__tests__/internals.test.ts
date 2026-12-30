import { expect, test, vi } from 'vitest'
import { ImageLoader, ImageUriCache } from '../modules/ImageLoader/index'
import {
  cancelIdleCallback,
  requestIdleCallback,
} from '../modules/requestIdleCallback/index'
import {
  atomic,
  stringifyValueWithProperty,
} from '../../../styling/StyleSheet/compiler/index'
import hash from '../../../styling/StyleSheet/compiler/hash'
import { resolveShadowValue } from '../../../styling/StyleSheet/compiler/resolveShadowValue'
import { preprocess } from '../../../styling/StyleSheet/preprocess'
import type { ShadowStyles } from '../styleTypes'

test('cache eviction keeps referenced images and drops the oldest released image', async () => {
  const entries = ImageUriCache._entries
  const capacity = ImageUriCache._maximumEntries
  ImageUriCache._entries = {}
  ImageUriCache._maximumEntries = 3
  vi.useFakeTimers()
  try {
    ImageUriCache.add('/active')
    vi.advanceTimersByTime(1)
    ImageUriCache.add('/old')
    ImageUriCache.remove('/old')
    vi.advanceTimersByTime(1)
    ImageUriCache.add('/new')
    ImageUriCache.remove('/new')

    expect(await ImageLoader.queryCache(['/old', '/new', '/active'])).toEqual({
      '/active': 'disk/memory',
      '/new': 'disk/memory',
    })
  } finally {
    vi.useRealTimers()
    ImageUriCache._entries = entries
    ImageUriCache._maximumEntries = capacity
  }
})

test('cancelling one idle callback leaves other queued work intact', () => {
  vi.useFakeTimers()
  try {
    const cancelled = vi.fn()
    const pending = vi.fn()
    const handle = requestIdleCallback(cancelled)
    requestIdleCallback(pending)
    cancelIdleCallback(Number(handle))
    vi.runAllTimers()
    expect(cancelled).not.toHaveBeenCalled()
    expect(pending).toHaveBeenCalledExactlyOnceWith({
      didTimeout: false,
      timeRemaining: expect.any(Function),
    })
  } finally {
    vi.useRealTimers()
  }
})

test('atomic width classes hash the same normalized CSS for numbers and pixel strings', () => {
  const normalized = stringifyValueWithProperty(12, 'width')
  expect(normalized).toBe('12px')
  const identifier = 'r-width-' + hash('width' + normalized)
  const [style, rules] = atomic({ width: 12 })
  expect(style.width).toBe(identifier)
  expect(rules).toEqual([[[`.${identifier}{width:12px;}`], 2.2]])
  expect(atomic({ width: '12px' })).toEqual([style, rules])
})

test('the shadow compiler and preprocessing agree on signed offsets and alpha', () => {
  const shadow = {
    shadowOffset: { width: -2, height: 4 },
    shadowRadius: 3,
    shadowOpacity: 0.5,
    shadowColor: 'rgba(10,20,30,0.5)',
  } satisfies ShadowStyles
  const boxShadow = resolveShadowValue(shadow)
  expect(boxShadow).toBe('-2px 4px 3px rgba(10,20,30,0.25)')
  expect(preprocess(shadow)).toEqual({ boxShadow })
})
