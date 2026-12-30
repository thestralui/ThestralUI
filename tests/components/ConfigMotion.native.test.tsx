import { createThestralUI, useReducedMotion } from 'thestralui/styling'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterAll, expect, test, vi } from 'vitest'
const notify = vi.hoisted(() => {
  const runtime = require('react-native')
  const previous = runtime.AccessibilityInfo
  let motion: ((next: boolean) => void) | undefined
  runtime.AccessibilityInfo = {
    isReduceMotionEnabled: async () => true,
    addEventListener: (event: string, fn: (next: boolean) => void) => {
      if (event === 'reduceMotionChanged') motion = fn
      return { remove() {} }
    },
  }
  return {
    change: (next: boolean) => motion?.(next),
    restore() {
      runtime.AccessibilityInfo = previous
    },
  }
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  AccessibilityInfo: require('react-native').AccessibilityInfo,
}))
afterAll(notify.restore)
test('a native config without media still observes reduced motion', async () => {
  const config = { ...getDefaultThestralUIConfig('native') }
  Reflect.deleteProperty(config, 'media')
  createThestralUI(config)
  let tree!: ReactTestRenderer
  function Preference() {
    return String(useReducedMotion())
  }
  try {
    await act(async () => {
      tree = create(<Preference />)
    })
    expect(tree.toJSON()).toBe('true')
    await act(async () => notify.change(false))
    expect(tree.toJSON()).toBe('false')
  } finally {
    await act(async () => tree?.unmount())
  }
})
