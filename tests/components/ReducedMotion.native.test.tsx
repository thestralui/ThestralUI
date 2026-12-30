import { expect, onTestFinished, test, vi } from 'vitest'
import { useSyncExternalStore } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { NativeMediaQueryList } from '../../packages/thestralui/src/setup/media/mediaQueryList.native'

const motion = vi.hoisted(() => {
  let changed!: (value: boolean) => void
  const initial = Promise.withResolvers<boolean>()
  let firstRead = true
  let current = false
  return {
    platform: 'ios',
    initial,
    read: () => {
      if (!firstRead) return Promise.resolve(current)
      firstRead = false
      return initial.promise
    },
    subscribe: (cb: typeof changed) => {
      changed = cb
    },
    change: (value: boolean) => {
      current = value
      changed(value)
    },
  }
})
vi.mock('react-native', async (load) => {
  const rn = await load<typeof import('react-native')>()
  return {
    ...rn,
    ActivityIndicator: 'ActivityIndicator',
    Platform: {
      ...rn.Platform,
      get OS() {
        return motion.platform
      },
    },
    AccessibilityInfo: {
      isReduceMotionEnabled: motion.read,
      addEventListener: (event: string, cb: (value: boolean) => void) => {
        if (event === 'reduceMotionChanged') motion.subscribe(cb)
        return { remove() {} }
      },
    },
  }
})

test('a live preference change wins over the stale initial native response', async () => {
  const query = new NativeMediaQueryList('(prefers-reduced-motion: reduce)')
  function Preference() {
    const enabled = useSyncExternalStore(
      (cb) => {
        query.addListener(cb)
        return () => query.removeListener(cb)
      },
      () => query.matches
    )
    return String(enabled)
  }
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(<Preference />)
  })
  try {
    expect(tree.toJSON()).toBe('true')
    await act(async () => motion.change(true))
    expect(tree.toJSON()).toBe('true')
    await act(async () => {
      motion.initial.resolve(false)
      await motion.initial.promise
    })
    expect(tree.toJSON()).toBe('true')
    await act(async () => motion.change(false))
    expect(tree.toJSON()).toBe('false')
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(['ios', 'android'])(
  'Spinner leaves motion preferences to the native activity indicator on %s',
  async (platform) => {
    motion.platform = platform
    vi.resetModules()
    vi.stubEnv('TEST_NATIVE_PLATFORM', platform)
    vi.stubGlobal('expo', { modules: {} })
    onTestFinished(() => {
      vi.unstubAllGlobals()
      vi.unstubAllEnvs()
      vi.resetModules()
    })
    const {
      ThestralUIProvider,
      createThestralUI,
      getNativeCapabilities,
      setupMatchMedia,
      useReducedMotion,
    } = await import('thestralui/styling')
    const { Spinner } =
      await import('@thestralui/ui/components/feedback/spinner/spinner.parts.native')
    expect(getNativeCapabilities().platform).toBe(platform)
    const config = createThestralUI(getDefaultThestralUIConfig())
    setupMatchMedia((query) => new NativeMediaQueryList(query))
    let tree!: TestRenderer.ReactTestRenderer
    const observedMotion = vi.fn()
    function Progress({ size }: { size: 'small' | 'large' }) {
      observedMotion(useReducedMotion())
      return <Spinner size={size} color="tomato" aria-label="Loading" />
    }
    const contents = (size: 'small' | 'large') => (
      <ThestralUIProvider config={config} defaultTheme="light">
        <Progress size={size} />
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = TestRenderer.create(contents('small'))
    })
    const updateSize = (size: 'small' | 'large') =>
      act(async () => tree.update(contents(size)))
    const indicators = () =>
      tree.root.findAll((node) => String(node.type) === 'ActivityIndicator')
    try {
      const indicator = indicators()[0]
      function expectProgress(size: 'small' | 'large') {
        expect(indicators()).toHaveLength(1)
        expect(indicators()[0]).toBe(indicator)
        expect(indicator.props).toMatchObject({
          size,
          animating: true,
          hidesWhenStopped: false,
          color: 'tomato',
        })
        const host = tree.root.find(
          (node) => typeof node.type === 'string' && node.props.role === 'progressbar'
        )
        expect(host.props['aria-label']).toBe('Loading')
        expect(host.findByType('ActivityIndicator' as never)).toBe(indicator)
        expect(
          tree.root.findAll((node) => node.props.style?.borderWidth > 0)
        ).toHaveLength(0)
      }
      expect(observedMotion).toHaveBeenLastCalledWith(false)
      expectProgress('small')
      await act(async () => motion.change(true))
      expect(observedMotion).toHaveBeenLastCalledWith(true)
      for (const size of ['small', 'large'] as const) {
        await updateSize(size)
        expectProgress(size)
      }
      await act(async () => motion.change(false))
      expect(observedMotion).toHaveBeenLastCalledWith(false)
      expectProgress('large')
    } finally {
      await act(async () => {
        motion.change(false)
        tree.unmount()
      })
    }
  }
)
