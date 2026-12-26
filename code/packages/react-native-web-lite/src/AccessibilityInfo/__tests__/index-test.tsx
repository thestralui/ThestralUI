import { expect, test, vi } from 'vitest'

test.each(['modern', 'legacy'])(
  'removes independent reduced-motion callbacks by identity with the %s API',
  async (api) => {
    const listeners = new Set<(event: { matches: boolean }) => void>()
    const add = listeners.add.bind(listeners)
    const remove = listeners.delete.bind(listeners)
    const media =
      api === 'modern'
        ? {
            addEventListener: (_type: string, listener: Parameters<typeof add>[0]) =>
              add(listener),
            removeEventListener: (
              _type: string,
              listener: Parameters<typeof remove>[0]
            ) => remove(listener),
          }
        : { addListener: add, removeListener: remove }
    vi.resetModules()
    vi.stubGlobal('matchMedia', () => media)
    try {
      const { AccessibilityInfo } = await import('..')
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
      vi.unstubAllGlobals()
      vi.resetModules()
    }
  }
)
