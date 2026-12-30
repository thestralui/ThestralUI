import './configure'
import { act, create } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import type { SystemPreferences } from '@thestralui/ui/components/surfaces/glass/appearance'

const reads = vi.hoisted(() => ({
  contrast: vi.fn(() => Promise.resolve(false)),
  motion: vi.fn(() => Promise.resolve(false)),
  events: new Map<string, (next: boolean) => void>(),
}))

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'android' },
  AccessibilityInfo: {
    isReduceMotionEnabled: reads.motion,
    isHighTextContrastEnabled: reads.contrast,
    addEventListener(name: string, listener: (next: boolean) => void) {
      reads.events.set(name, listener)
      return { remove: () => reads.events.delete(name) }
    },
  },
}))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  reads.events.clear()
})

test('a queued blur event from a detached window cannot override the new window policy', async () => {
  const changes: ((event: { reduced: boolean }) => void)[] = []
  const remove = vi.fn()
  vi.stubGlobal('expo', {
    modules: {
      ThestralMaterial: {
        isTransparencyReduced: () => true,
        addListener(name: string, notify: (event: { reduced: boolean }) => void) {
          expect(name).toBe('transparencyChanged')
          changes.push(notify)
          return { remove }
        },
      },
    },
  })
  vi.resetModules()
  await import('./configure')
  const { useSystemPreferences } =
    await import('@thestralui/ui/components/surfaces/glass/system-appearance.native')
  const frames: SystemPreferences[] = []
  function Reader() {
    frames.push(useSystemPreferences())
    return null
  }
  let view!: ReturnType<typeof create>
  try {
    await act(async () => {
      view = create(<Reader />)
    })
    await act(async () => view.unmount())
    expect(remove).toHaveBeenCalledOnce()
    await act(async () => {
      view = create(<Reader />)
    })
    expect(changes).toHaveLength(2)
    expect(frames.at(-1)?.reduceTransparency).toBe(true)
    await act(async () => changes[0]({ reduced: false }))
    expect(frames.at(-1)?.reduceTransparency).toBe(true)
    await act(async () => changes[1]({ reduced: false }))
    expect(frames.at(-1)?.reduceTransparency).toBe(false)
  } finally {
    if (view) await act(async () => view.unmount())
  }
  expect(remove).toHaveBeenCalledTimes(2)
})

test('a failed initial contrast read leaves live Android preferences connected', async () => {
  reads.contrast.mockRejectedValueOnce(new Error('Activity unavailable'))
  vi.resetModules()
  await import('./configure')
  const { useSystemPreferences } =
    await import('@thestralui/ui/components/surfaces/glass/system-appearance.native')
  const frames: SystemPreferences[] = []
  function Reader() {
    frames.push(useSystemPreferences())
    return null
  }
  let view!: ReturnType<typeof create>
  try {
    await act(async () => {
      view = create(<Reader />)
    })
    expect(frames.at(-1)?.increaseContrast).toBe(false)
    await act(async () => reads.events.get('highTextContrastChanged')!(true))
    expect(frames.at(-1)?.increaseContrast).toBe(true)
    await act(async () => reads.events.get('reduceMotionChanged')!(true))
    expect(frames.at(-1)?.reduceMotion).toBe(true)
  } finally {
    if (view) await act(async () => view.unmount())
  }
  expect(reads.events.size).toBe(0)
})
