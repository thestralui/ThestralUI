process.env.THESTRALUI_TARGET = 'native'

import { useLayoutEffect } from 'react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { safeAreaVariableNames } from '@thestralui/core/style/grammar/runtime'
import { act, render } from '@testing-library/react-native'
import React from 'react'
const { SafeAreaFrameContext, SafeAreaInsetsContext } =
  require('react-native-safe-area-context') as typeof import('react-native-safe-area-context')
import { afterEach, expect, test, vi } from 'vitest'

// keep the built runtime import before setup: the resolver and tracker must observe
// setup performed after their modules were first evaluated.
import * as NativeCore from '@thestralui/test-native/styling'
import { getSafeArea } from '../../packages/thestralui/src/setup/native/safeAreaState'
import { setupSafeArea } from 'thestralui/native'
setupSafeArea()

const { ThestralUIProvider, View, createThestralUI } =
  NativeCore as typeof import('thestralui/styling')
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const safeArea = getSafeArea()
const initialInsets = { top: 12, right: 13, bottom: 14, left: 15 }
const initialFrame = { x: 0, y: 0, width: 390, height: 844 }

let updateInsets: React.Dispatch<React.SetStateAction<typeof initialInsets>>

function SafeAreaHarness({ children }: { children: React.ReactNode }) {
  const [insets, setInsets] = React.useState(initialInsets)
  useLayoutEffect(() => {
    updateInsets = setInsets
  }, [])

  return (
    <SafeAreaFrameContext.Provider value={initialFrame}>
      <SafeAreaInsetsContext.Provider value={insets}>
        {children}
      </SafeAreaInsetsContext.Provider>
    </SafeAreaFrameContext.Provider>
  )
}

function paddingTop(node: ReturnType<typeof render>): unknown {
  const root = node.toJSON()
  if (!root || Array.isArray(root)) return undefined
  const style = root.props.style
  const values = (Array.isArray(style) ? style : [style]).flat(Infinity)
  return values.find((value) => value?.paddingTop !== undefined)?.paddingTop
}

afterEach(() => {
  vi.restoreAllMocks()
  safeArea.set({
    didSetup: true,
    enabled: true,
  })
})

test('safe-area values follow provider inset changes without a parent rerender', async () => {
  const renderCount = { current: 0 }
  const stableTree = (
    <ThestralUIProvider config={config} defaultTheme="light">
      <View
        data-test-renders={renderCount}
        paddingTop={safeAreaVariableNames.top}
        testID="safe-area-value"
      />
    </ThestralUIProvider>
  )
  const node = render(<SafeAreaHarness>{stableTree}</SafeAreaHarness>)

  expect(paddingTop(node)).toBe(12)
  const rendersBeforeUpdate = renderCount.current

  await act(async () => {
    updateInsets({ top: 44, right: 13, bottom: 14, left: 15 })
  })

  expect(paddingTop(node)).toBe(44)
  expect(renderCount.current).toBe(rendersBeforeUpdate + 1)
})

test('ordinary components never read or subscribe to the safe-area store', () => {
  const globalState = globalThis as typeof globalThis & {
    __thestralui_safe_area__: object
    __thestralui_safe_area_subscriptions__: {
      listeners: Set<() => void>
    }
  }
  const state = globalState.__thestralui_safe_area__
  // subscription storage is intentionally lazy; initialize it through the
  // public accessor before measuring that ordinary components add nothing.
  const disposeProbe = safeArea.subscribe(() => {})
  disposeProbe()
  let reads = 0
  globalState.__thestralui_safe_area__ = new Proxy(state, {
    get(target, property, receiver) {
      reads++
      return Reflect.get(target, property, receiver)
    },
  })

  const measure = (count: number) => {
    reads = 0
    const listenersBefore =
      globalState.__thestralui_safe_area_subscriptions__.listeners.size
    const node = render(
      <SafeAreaHarness>
        <ThestralUIProvider config={config} defaultTheme="light">
          {Array.from({ length: count }, (_, index) => (
            <View key={index} paddingTop="10px" />
          ))}
        </ThestralUIProvider>
      </SafeAreaHarness>
    )
    const result = {
      reads,
      subscriptions:
        globalState.__thestralui_safe_area_subscriptions__.listeners.size -
        listenersBefore,
    }
    node.unmount()
    return result
  }

  let one: ReturnType<typeof measure>
  let fifty: ReturnType<typeof measure>
  try {
    one = measure(1)
    fifty = measure(50)
  } finally {
    globalState.__thestralui_safe_area__ = state
  }

  expect(fifty.reads).toBe(one.reads)
  expect(one.subscriptions).toBe(0)
  expect(fifty.subscriptions).toBe(0)
})

test('missing native setup reports the required setup and provider once', () => {
  safeArea.set({
    didSetup: false,
    enabled: false,
    initialMetrics: null,
  })
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

  render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <View paddingTop={safeAreaVariableNames.right} testID="safe-area-value" />
      <View paddingBottom={safeAreaVariableNames.bottom} />
    </ThestralUIProvider>
  )

  expect(warn).toHaveBeenCalledTimes(1)
  expect(warn.mock.calls[0][0]).toContain('setupSafeArea()')
  expect(warn.mock.calls[0][0]).toContain('SafeAreaProvider')
})
