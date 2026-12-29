import * as renderList from '../../packages/integrations/rendering/legend-list/src/list.native'
import { Session } from 'node:inspector/promises'
import { createAnimations } from 'thestralui/animations/reanimated'
import { defaultConfig } from 'thestralui/presets/v6'
import {
  createThestralUI,
  forceUpdateThemes,
  getThemeProviderChainSizes,
  Theme,
  ThestralUIProvider,
} from 'thestralui/styling'
import { Glass } from 'thestralui/glass'
import { FastList } from '@thestralui/private-ui/fast-list'
import { PortalProvider } from 'thestralui/unstyled'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { Activity, Profiler } from 'react'
import Renderer, { act } from 'react-test-renderer'
import {
  Button,
  Input,
  ListItem,
  ScrollView,
  SizableText,
  XStack,
  YStack,
} from 'thestralui'
import { expect, test, vi } from 'vitest'

const mappers = vi.hoisted(() => ({ next: 0, live: new Set<number>() }))

const preferences = vi.hoisted(() => {
  const native = require('react-native')
  native.Platform.OS = 'ios'
  const active = new Map<() => void, string>()
  native.AccessibilityInfo = {
    isDarkerSystemColorsEnabled: async () => false,
    isReduceTransparencyEnabled: async () => false,
    isScreenReaderEnabled: async () => false,
    addEventListener(event: string, listener: () => void) {
      active.set(listener, event)
      return { remove: () => active.delete(listener) }
    },
  }
  return active
})
vi.mock('react-native', async (original) => {
  const rn = await original<typeof import('react-native')>()
  return {
    ...rn,
    unstable_batchedUpdates: (update: () => void) => update(),
    I18nManager: { isRTL: false },
    RefreshControl: 'RefreshControl',
    Platform: { ...rn.Platform, OS: 'ios' },
    Dimensions: {
      ...rn.Dimensions,
      get: () => ({ width: 390, height: 844, scale: 3, fontScale: 1 }),
    },
    AccessibilityInfo: require('react-native').AccessibilityInfo,
    Animated: {
      ...rn.Animated,
      View: rn.View,
      ScrollView: rn.ScrollView,
      Value: class {
        setValue() {}
      },
    },
    StyleSheet: {
      ...rn.StyleSheet,
      flatten: (style: unknown) => Object.assign({}, ...[style].flat(Infinity)),
    },
  }
})

// Run the installed native hook. Replace the UI runtime at its mapper boundary.
vi.mock('react-native-worklets', async (original) => ({
  ...(await original<typeof import('react-native-worklets')>()),
  // Complete UI-thread cancellation inline in this single-runtime renderer.
  scheduleOnUI: <Args extends unknown[]>(
    operation: (...args: Args) => void,
    ...args: Args
  ) => operation(...args),
}))
vi.mock('react-native-reanimated/src/core.ts', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  startMapper() {
    const id = ++mappers.next
    mappers.live.add(id)
    return id
  },
  stopMapper(id: number) {
    mappers.live.delete(id)
  },
}))
vi.mock('react-native-reanimated', async (original) => ({
  ...(await original<typeof import('react-native-reanimated')>()),
  ...(await import(
    'react-native-reanimated/src/hook/useAnimatedStyle.native.ts' as string
  )),
  ...(await import(
    'react-native-reanimated/src/hook/useAnimatedReaction.native.ts' as string
  )),
}))

const config = createThestralUI({
  ...defaultConfig,
  animations: createAnimations({ medium: { damping: 16, stiffness: 90 } }),
})
const commits = vi.fn()
const detail = (
  <Profiler id="detail" onRender={commits}>
    <Theme name="dark">
      <PortalProvider>
        <ScrollView contentContainerStyle={{ backgroundColor: 'background' }}>
          <YStack>
            <Glass.Group>
              <Glass>
                <SizableText color="color">Venue</SizableText>
              </Glass>
            </Glass.Group>
            <XStack opacity={0.8} transition="medium">
              <Button>Reserve</Button>
              <Input id="search" placeholder="Search venues" />
            </XStack>
            <ListItem title="Opening hours" />
            <FastList
              renderList={renderList}
              horizontal
              data={['Hours', 'Reviews']}
              estimatedItemSize={80}
              renderItem={({ item }) => <SizableText>{item}</SizableText>}
            />
            <Sheet modal open snapPoints={[50]}>
              <Sheet.Container>
                <SizableText>Hours</SizableText>
              </Sheet.Container>
            </Sheet>
          </YStack>
        </ScrollView>
      </PortalProvider>
    </Theme>
  </Profiler>
)

test('departing, retaining and pre-rendering a detail screen release its theme subscriptions', async () => {
  vi.useFakeTimers({
    toFake: [
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'requestAnimationFrame',
      'cancelAnimationFrame',
    ],
  })
  const resources = () => ({
    scheduled: vi.getTimerCount(),
    ...getThemeProviderChainSizes(),
    mappers: mappers.live.size,
    preferences: [...preferences.values()].sort(),
  })
  const before = resources()
  let page!: Renderer.ReactTestRenderer
  const route = (mode: 'hidden' | 'visible', key = 0) => (
    <Activity mode={mode}>
      <ThestralUIProvider config={config} defaultTheme="light" key={key}>
        {detail}
      </ThestralUIProvider>
    </Activity>
  )
  const mount = () =>
    act(async () => {
      page = Renderer.create(route('visible'))
    })
  const depart = () => act(async () => page.unmount())
  const display = (mode: 'visible' | 'hidden', key = 0) =>
    act(async () => page.update(route(mode, key)))
  try {
    for (let i = 0; i < 50; i++) {
      await mount()
      expect(getThemeProviderChainSizes().parents).toBeGreaterThan(before.parents)
      await depart()
      expect(resources()).toEqual(before)
    }
    await mount()
    const visible = resources()
    expect(visible.mappers).toBeGreaterThan(before.mappers)
    expect(visible.preferences).toEqual(
      expect.arrayContaining([
        'reduceMotionChanged',
        'darkerSystemColorsChanged',
        'screenReaderChanged',
      ])
    )
    // UIKit observes transparency internally. A JS listener here would mean
    // this header entered the emulated material implementation.
    expect(visible.preferences).not.toContain('reduceTransparencyChanged')
    expect(
      page.root.findAll((node) => String(node.type) === 'SystemMaterialView')
    ).toHaveLength(1)
    for (let i = 0; i < 50; i++) {
      await display('hidden')
      expect(resources()).toEqual(before)
      commits.mockClear()
      await act(async () => forceUpdateThemes())
      expect(commits).not.toHaveBeenCalled()
      await display('visible')
      expect(resources()).toEqual(visible)
    }
    await display('hidden')
    for (let i = 1; i <= 50; i++) {
      await display('hidden', i)
      expect(resources()).toEqual(before)
    }
    await display('visible', 50)
    expect(resources()).toEqual(visible)
  } finally {
    await act(async () => page?.unmount())
    const remaining = resources()
    vi.useRealTimers()
    expect(remaining).toEqual(before)
  }
}, 15000)

test('the last theme accessor releases its departing route children', async () => {
  const { setFlagsFromString } = await import('node:v8')
  const { runInNewContext } = await import('node:vm')
  setFlagsFromString('--expose-gc')
  const collect = runInNewContext('gc') as () => void
  async function visit() {
    const children = <>{'Hours'}</>
    const reference = new WeakRef(children)
    let page!: Renderer.ReactTestRenderer
    await act(async () => {
      page = Renderer.create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Theme name="dark">{children}</Theme>
        </ThestralUIProvider>
      )
    })
    await act(async () => page.unmount())
    return reference
  }
  const reference = await visit()
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0)
  })
  collect()
  expect(reference.deref()).toBeUndefined()
})

test('a retained screen skips theme snapshots on refresh and on a hidden prop update', async () => {
  const session = new Session()
  session.connect()
  const reads = async () => {
    const { result } = await session.post('Profiler.takePreciseCoverage')
    return result
      .flatMap((script) => script.functions)
      .filter((fn) => fn.functionName.startsWith('getSnapshotImpl'))
      .reduce((sum, fn) => sum + fn.ranges[0].count, 0)
  }
  const render = (mode: 'hidden' | 'visible', name: 'light' | 'dark') => (
    <Activity mode={mode}>
      <ThestralUIProvider config={config} defaultTheme={name}>
        {detail}
      </ThestralUIProvider>
    </Activity>
  )
  let page!: Renderer.ReactTestRenderer
  try {
    await session.post('Profiler.enable')
    await session.post('Profiler.startPreciseCoverage', {
      callCount: true,
      detailed: false,
    })
    await act(async () => {
      page = Renderer.create(render('visible', 'light'))
    })
    expect(await reads()).toBeGreaterThan(0)
    await act(async () => page.update(render('hidden', 'light')))
    await reads()
    await act(async () => forceUpdateThemes())
    await act(async () => page.update(render('hidden', 'dark')))
    expect(await reads()).toBe(0)
    await act(async () => page.update(render('visible', 'dark')))
    expect(await reads()).toBeGreaterThan(0)
  } finally {
    await act(async () => page?.unmount())
    session.disconnect()
  }
})
