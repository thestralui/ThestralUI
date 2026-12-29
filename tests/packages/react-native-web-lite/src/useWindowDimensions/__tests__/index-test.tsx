import { act, renderHook } from '@testing-library/react'
import { Dimensions } from '@thestralui/web/environment/Dimensions'
import { useWindowDimensions } from '@thestralui/web/environment/useWindowDimensions/index'

declare const expect: typeof import('@jest/globals').expect
declare const test: typeof import('@jest/globals').test

test('window dimensions follow the live snapshot and release the subscription', () => {
  const subscribe = Dimensions.addEventListener
  let active = 0
  Dimensions.addEventListener = function (type, listener) {
    const subscription = subscribe.call(this, type, listener)
    active++
    return {
      remove() {
        active--
        subscription.remove()
      },
    }
  }
  try {
    const { result, unmount } = renderHook(useWindowDimensions)
    const initial = result.current
    expect(initial).toBe(Dimensions.get('window'))
    expect(active).toBe(1)
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })
    expect(result.current).not.toBe(initial)
    expect(result.current).toBe(Dimensions.get('window'))
    unmount()
    expect(active).toBe(0)
  } finally {
    Dimensions.addEventListener = subscribe
  }
})
