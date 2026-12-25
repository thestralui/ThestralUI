import { createThestralUI, useReducedMotion } from '@thestralui/core'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterAll, expect, test, vi } from 'vitest'
// The prebuilt native core uses CommonJS for its platform host.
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
