export {}

declare const expect: typeof import('@jest/globals').expect
declare const test: typeof import('@jest/globals').test

type Listener = (event: { matches: boolean }) => void
const listeners = new Set<Listener>()
const media: {
  addListener(listener: Listener): void
  removeListener(listener: Listener): void
  addEventListener?(type: string, listener: Listener): void
  removeEventListener?(type: string, listener: Listener): void
} = {
  addListener: listeners.add.bind(listeners),
  removeListener: listeners.delete.bind(listeners),
}

test.each(['modern', 'legacy'])(
  'removes independent reduced-motion callbacks by identity with the %s API',
  async (api) => {
    // The module retains a single query object throughout its lifetime.
    if (api === 'modern') {
      media.addEventListener = (_type, listener) => media.addListener(listener)
      media.removeEventListener = (_type, listener) => media.removeListener(listener)
    } else {
      delete media.addEventListener
      delete media.removeEventListener
    }

    const original = Object.getOwnPropertyDescriptor(window, 'matchMedia')
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: () => media,
    })
    try {
      const { AccessibilityInfo } =
        await import('@thestralui/web/device/AccessibilityInfo/index')
      const subscribe = (values: boolean[]) =>
        AccessibilityInfo.addEventListener('reduceMotionChanged', (value: boolean) =>
          values.push(value)
        )
      const first: boolean[] = []
      const second: boolean[] = []
      const a = subscribe(first)
      const b = subscribe(second)
      for (const listener of listeners) listener({ matches: true })
      a.remove()
      for (const listener of listeners) listener({ matches: false })
      b.remove()
      expect(first).toEqual([true])
      expect(second).toEqual([true, false])
      expect(listeners.size).toBe(0)
    } finally {
      listeners.clear()
      if (original) Object.defineProperty(window, 'matchMedia', original)
      else Reflect.deleteProperty(window, 'matchMedia')
    }
  }
)
