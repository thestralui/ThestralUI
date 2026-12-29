import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect, vi } from 'vitest'

class Value {
  constructor(public _value: number) {}
  stopAnimation() {}
}

const pending = new Set<(result: { finished: boolean }) => void>()

vi.mock('react-native', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-native')>()
  return {
    ...actual,
    Animated: {
      ...actual.Animated,
      Value,
      timing: () => {
        let end: (result: { finished: boolean }) => void
        return {
          start(callback: typeof end) {
            end = callback
            pending.add(callback)
          },
          stop() {
            if (pending.delete(end)) end({ finished: false })
          },
        }
      },
    },
    Easing: { bezier: () => (t: number) => t },
  }
})
vi.mock(
  '../../packages/thestralui/dist/esm/setup/styling/internal-runtime.native.js',
  async (original) => ({
    ...(await original<Record<string, unknown>>()),
    useThemeWithState: () => [null, { scheme: 'light', name: 'light' }],
  })
)
const { createAnimations } = await import('thestralui/animations/rn')
const { useAnimations } = createAnimations({ quick: 'ease 100ms' })
test('an interrupted exit waits for the replacement style animation', async () => {
  const complete = vi.fn()
  function Frame({ opacity }: { opacity: number }) {
    useAnimations!({
      props: { transition: 'quick' },
      style: { opacity },
      componentState: { unmounted: false },
      presence: [
        false,
        complete,
        {
          id: 'frame',
          isPresent: false,
          initial: false,
          register: () => () => {},
          onExitComplete: complete,
        },
      ],
      staticConfig: {},
      styleProps: { isAnimated: true },
      theme: {},
      themeName: 'light',
      stateRef: { current: { startedUnhydrated: false } },
    } as Parameters<NonNullable<typeof useAnimations>>[0])
    return null
  }
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(<Frame opacity={0.5} />)
    })
    expect(pending.size).toBe(1)
    await act(async () => tree.update(<Frame opacity={0} />))
    expect(pending.size).toBe(1)
    expect(complete).not.toHaveBeenCalled()
    await act(async () => {
      for (const end of pending) end({ finished: true })
    })
    expect(complete).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree?.unmount())
    pending.clear()
  }
})
