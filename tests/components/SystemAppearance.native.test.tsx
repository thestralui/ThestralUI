import './configure'
import { createElement } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import type { SystemPreferences } from '@thestralui/ui/components/surfaces/glass/appearance'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios' },
}))

test('each UIKit preference reaches the subscriber, live settings win the initial read, and feedback uses its semantic kind', async () => {
  const settings: SystemPreferences = {
    boldText: true,
    buttonShapes: true,
    reduceMotion: true,
    reduceTransparency: true,
    increaseContrast: true,
    differentiateWithoutColor: true,
    onOffLabels: true,
    preferCrossFade: true,
  }
  let update!: (value: SystemPreferences) => void
  let finishRead!: (value: SystemPreferences) => void
  const feedback = vi.fn(),
    remove = vi.fn()
  const addListener = vi.fn((_event, callback) => {
    update = callback
    return { remove }
  })
  vi.stubGlobal('expo', {
    modules: {
      ThestralAppearance: {
        getSettings: () =>
          new Promise<SystemPreferences>((resolve) => {
            finishRead = resolve
          }),
        addListener,
        feedback,
      },
    },
  })
  vi.resetModules()
  await import('./configure')
  const { performHaptic, useSystemPreferences } =
    await import('@thestralui/ui/components/surfaces/glass/system-appearance.native')
  const { systemColorTokens } =
    await import('@thestralui/ui/styling/theme/resolve-system-colors.native')
  const renders: SystemPreferences[] = []
  function Reader() {
    renders.push(useSystemPreferences())
    return null
  }
  let tree: TestRenderer.ReactTestRenderer | undefined
  try {
    await act(async () => {
      tree = TestRenderer.create(createElement(Reader))
    })
    await act(async () => {
      update(settings)
      finishRead({ ...settings, boldText: false })
    })
    expect(renders.at(-1)).toEqual(settings)
    expect(addListener).toHaveBeenCalledOnce()
    await act(async () => update({ ...settings, preferCrossFade: false }))
    expect(renders.at(-1)?.preferCrossFade).toBe(false)
    for (const kind of [
      'selection',
      'light',
      'medium',
      'heavy',
      'success',
      'warning',
      'error',
    ] as const)
      performHaptic(kind)
    expect(feedback.mock.calls.flat()).toEqual([
      'selection',
      'light',
      'medium',
      'heavy',
      'success',
      'warning',
      'error',
    ])
    expect(systemColorTokens('dark').systemLabel).toEqual({ semantic: ['labelColor'] })
    expect(systemColorTokens('light').systemSurface).toEqual({
      semantic: ['systemBackgroundColor'],
    })
  } finally {
    await act(async () => tree?.unmount())
    vi.unstubAllGlobals()
  }
  expect(remove).toHaveBeenCalledOnce()
})
