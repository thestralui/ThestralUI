import { render } from '@testing-library/react'
import { ImageLoader } from '@thestralui/web/react-native-web-internals'
import { Image } from '@thestralui/web/rendering/Image/index'

declare const expect: typeof import('@jest/globals').expect
declare const test: typeof import('@jest/globals').test

test.each(['load', 'error'])(
  'calls onLoadStart and onLoadEnd without arguments on %s',
  (outcome) => {
    const calls: unknown[][] = []
    const event = { nativeEvent: { type: 'load' } }
    const originalLoad = ImageLoader.load
    try {
      ImageLoader.load = (_uri, onLoad, onError) => {
        if (outcome === 'load') onLoad(event)
        else onError()
        return -1
      }
      const view = render(
        <Image
          source="/image.jpg"
          aria-label="Book cover"
          onLoadStart={(...args) => calls.push(['start', ...args])}
          onLoad={(...args) => calls.push(['load', ...args])}
          onError={(...args) => calls.push(['error', ...args])}
          onLoadEnd={(...args) => calls.push(['end', ...args])}
        />
      )
      if (outcome === 'load') {
        expect(view.container.querySelector('img')?.getAttribute('alt')).toBe(
          'Book cover'
        )
      } else {
        expect(view.container.querySelector('img')).toBeNull()
      }
      view.unmount()
      const result =
        outcome === 'load'
          ? event
          : { nativeEvent: { error: 'Failed to load resource /image.jpg (404)' } }
      expect(calls).toStrictEqual([['start'], [outcome, result], ['end']])
    } finally {
      ImageLoader.load = originalLoad
    }
  }
)
