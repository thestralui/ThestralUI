import { a11y } from './glassNativeFixture'
import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider, useHighContrast } from '@thestralui/core'
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { Activity, createElement } from 'react'
import { AccessibilityInfo } from 'react-native'
import Renderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { Glass } from '@thestralui/glass'

const { FallbackGlass } = await vi.importActual<
  typeof import('../glass/src/FallbackGlass.native')
>('../glass/dist/esm/FallbackGlass.native.js')

vi.mock('../glass/dist/esm/nativeModules.native.js', () => ({
  loadGlassModules: () => ({
    GlassView: (props: object) => createElement('GlassView', props),
    BlurView: (props: object) => createElement('BlurView', props),
    GlassContainer: (props: object) => createElement('GlassContainer', props),
  }),
}))

const config = createThestralUI(defaultConfig)
const event = (height: number) => ({
  nativeEvent: { layout: { x: 0, y: 0, width: 100, height } },
})

test.each(['unmount', 'hide'] as const)(
  'disconnects Glass preferences and material refits on %s for 50 cycles',
  async (exit) => {
    const layout = vi.fn()
    const detail = (
      <ThestralUIProvider config={config} defaultTheme="light">
        <Glass.Group>
          <Glass testID="header" borderRadius="full" onLayout={layout} />
          <Glass />
        </Glass.Group>
      </ThestralUIProvider>
    )
    const scene = (mode: 'hidden' | 'visible') => (
      <Activity mode={mode}>{detail}</Activity>
    )
    const active = new Map<string, (value: boolean) => void>()
    const stores = new Map<string, Set<unknown>>()
    // Each store adds its first subscriber just before it opens the native connection.
    const additions = vi.spyOn(Set.prototype, 'add')
    const add = vi
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockImplementation((name, notify) => {
        if (!stores.has(name))
          stores.set(name, additions.mock.contexts.at(-1) as Set<unknown>)
        expect(active.has(name)).toBe(false)
        active.set(name, notify)
        return { remove: () => active.delete(name) }
      })
    let tree: Renderer.ReactTestRenderer | undefined
    vi.useFakeTimers({
      toFake: [
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
      ],
    })
    try {
      const timers = vi.getTimerCount()
      const visit = async (pass: number) => {
        await act(async () => {
          if (tree) tree.update(scene('visible'))
          else tree = Renderer.create(scene('visible'))
        })
        if (pass === 0) additions.mockRestore()
        expect(stores.has('reduceTransparencyChanged')).toBe(false)
        const host = tree!.root.find(
          (node) => String(node.type) === 'GlassView' && node.props.testID === 'header'
        )
        const lateLayout = host.props.onLayout
        await act(async () => lateLayout(event(40)))
        await act(async () => lateLayout(event(60)))
        expect(vi.getTimerCount()).toBe(timers + 1)
        await act(async () => {
          if (exit === 'hide') tree!.update(scene('hidden'))
          else {
            tree!.unmount()
            tree = undefined
          }
        })
        expect(active.size).toBe(0)
        for (const store of stores.values()) expect(store.size).toBe(0)
        expect(vi.getTimerCount()).toBe(timers)
        layout.mockClear()
        await act(async () => lateLayout(event(80)))
        expect(vi.getTimerCount()).toBe(timers)
        expect(layout).not.toHaveBeenCalled()
      }
      for (let pass = 0; pass < 50; pass++) await visit(pass)
    } finally {
      await act(async () => tree?.unmount())
      vi.useRealTimers()
      additions.mockRestore()
      add.mockRestore()
    }
  }
)

test('a retired transparency query and listener cannot replace a reconnected material', async () => {
  const first = Promise.withResolvers<boolean>()
  const query = vi
    .spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled')
    .mockReturnValueOnce(first.promise)
    .mockResolvedValue(false)
  const add = vi.spyOn(AccessibilityInfo, 'addEventListener')
  const scene = (mode: 'visible' | 'hidden') => (
    <Activity mode={mode}>
      <ThestralUIProvider config={config} defaultTheme="light">
        <FallbackGlass />
      </ThestralUIProvider>
    </Activity>
  )
  let tree!: Renderer.ReactTestRenderer
  try {
    await act(async () => {
      tree = Renderer.create(scene('visible'))
    })
    const original = add.mock.calls.find(
      ([event]) => event === 'reduceTransparencyChanged'
    )![1]
    await act(async () => tree.update(scene('hidden')))
    await act(async () => tree.update(scene('visible')))
    await act(async () => {
      original(true)
      first.resolve(true)
    })
    expect(tree.root.findAll((node) => String(node.type) === 'BlurView')).toHaveLength(1)
    expect(query).toHaveBeenCalledTimes(2)
  } finally {
    await act(async () => tree?.unmount())
    add.mockRestore()
    query.mockRestore()
  }
})

test('reveal keeps the confirmed contrast until the new native query completes', async () => {
  const refreshed = Promise.withResolvers<boolean>()
  a11y.contrastInitial = Promise.resolve(true)
  function Preference() {
    return useHighContrast() ? 'high' : 'standard'
  }
  const scene = (mode: 'hidden' | 'visible') => (
    <Activity mode={mode}>
      <Preference />
    </Activity>
  )
  let tree!: import('react-test-renderer').ReactTestRenderer
  try {
    await act(async () => {
      tree = Renderer.create(scene('visible'))
    })
    expect(tree.toJSON()).toBe('high')
    await act(async () => tree.update(scene('hidden')))
    a11y.contrastInitial = refreshed.promise
    await act(async () => tree.update(scene('visible')))
    expect(tree.toJSON()).toBe('high')
    await act(async () => refreshed.resolve(false))
    expect(tree.toJSON()).toBe('standard')
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('the contrast store releases the removed platform subscription object', async () => {
  setFlagsFromString('--expose-gc')
  const collect = runInNewContext('gc') as () => void
  let subscription!: WeakRef<object>
  const attach = AccessibilityInfo.addEventListener
  const native = vi
    .spyOn(AccessibilityInfo, 'addEventListener')
    .mockImplementation((event, listener) => {
      const handle = attach(event, listener)
      if (event === 'darkerSystemColorsChanged') subscription = new WeakRef(handle)
      return handle
    })
  function Preference() {
    useHighContrast()
    return null
  }
  let tree!: Renderer.ReactTestRenderer
  try {
    await act(async () => {
      tree = Renderer.create(<Preference />)
    })
    expect(subscription.deref()).toBeDefined()
    await act(async () => tree.unmount())
    native.mockClear()
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0)
    })
    collect()
    expect(subscription.deref()).toBeUndefined()
  } finally {
    native.mockRestore()
  }
})
