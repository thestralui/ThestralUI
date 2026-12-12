import { expect, test, vi } from 'vitest'
import { useSyncExternalStore } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI, setupMatchMedia } from '@thestralui/core'
import { Spinner } from '../spinner/src/Spinner.native'
import { NativeMediaQueryList } from '../../core/react-native-media-driver/src/mediaQueryList.native'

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
      addEventListener: (_event: string, cb: (value: boolean) => void) =>
        motion.subscribe(cb),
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
  'Spinner stays visible and stops moving on %s',
  async (platform) => {
    motion.platform = platform
    const config = createThestralUI(getDefaultThestralUIConfig())
    setupMatchMedia((query) => new NativeMediaQueryList(query))
    let tree!: TestRenderer.ReactTestRenderer
    const contents = (size: 'small' | 'large') => (
      <ThestralUIProvider config={config} defaultTheme="light">
        <Spinner size={size} color="tomato" aria-label="Loading" />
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
      expect(indicators()).toHaveLength(1)
      expect(indicators()[0].props.animating).not.toBe(false)
      await act(async () => motion.change(true))
      for (const [size, diameter] of [
        ['small', 20],
        ['large', 36],
      ] as const) {
        await updateSize(size)
        if (platform === 'ios') {
          expect(indicators()[0].props).toMatchObject({
            size,
            animating: false,
            hidesWhenStopped: false,
            color: 'tomato',
          })
        } else {
          expect(indicators()).toHaveLength(0)
          const ring = tree.root.find((node) => node.props.style?.borderWidth > 0)
          expect(ring.props.style).toMatchObject({
            width: diameter,
            height: diameter,
            borderRadius: diameter / 2,
            borderColor: 'tomato',
            alignSelf: 'center',
          })
          const hostStyle = (node: TestRenderer.ReactTestInstance) =>
            Object.assign({}, ...[node.props.style].flat(Infinity).filter(Boolean))
          const host = tree.root.find(
            (node) => String(node.type) === 'View' && hostStyle(node).borderTopWidth > 0
          )
          expect(hostStyle(host)).toMatchObject({
            width: diameter,
            height: diameter,
            borderTopLeftRadius: diameter / 2,
            borderTopRightRadius: diameter / 2,
            borderBottomLeftRadius: diameter / 2,
            borderBottomRightRadius: diameter / 2,
            borderTopColor: 'transparent',
            borderRightColor: 'tomato',
            borderBottomColor: 'tomato',
            borderLeftColor: 'tomato',
            alignSelf: 'center',
          })
        }
      }
      await act(async () => motion.change(false))
      expect(indicators()).toHaveLength(1)
      expect(indicators()[0].props.animating).not.toBe(false)
    } finally {
      await act(async () => {
        motion.change(false)
        tree.unmount()
      })
    }
  }
)
