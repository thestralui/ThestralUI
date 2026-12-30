import { act, render, renderHook } from '@testing-library/react'
import { startTransition, Suspense, useMemo } from 'react'
import { expect, test } from 'vitest'
import config from '@thestralui/test-config'
import {
  _mediaListenerStats,
  configureMedia,
  createThestralUI,
  setMediaState,
  updateMediaListeners,
  useMedia,
} from 'thestralui/styling'

const conf = createThestralUI(config.getDefaultThestralUIConfig())
const replace = (media?: Record<string, { minWidth: number }>) =>
  act(() => configureMedia({ ...conf, media } as any))

test('adding a breakpoint updates spread and key-only readers even when old matches stay unchanged', () => {
  replace({})
  const spread = renderHook(() => {
    const media = useMedia()
    return useMemo(() => ({ ...media }), [media])
  })
  const keys = renderHook(() => Object.keys(useMedia()))
  const sm = { minWidth: 10000 }
  const md = { minWidth: 20000 }
  replace({ sm })
  expect(spread.result.current).toEqual({ sm: false })
  expect(keys.result.current).toEqual(['sm'])
  replace({ sm, md })
  expect(spread.result.current).toEqual({ sm: false, md: false })
  expect(keys.result.current).toEqual(['sm', 'md'])
  replace()
  expect(spread.result.current).toEqual({})
  expect(keys.result.current).toEqual([])
})

test('an abandoned render cannot keep a media subscription after unmount', async () => {
  replace({ sm: { minWidth: 10000 } })
  const pending = new Promise<void>(() => {})
  function Reader({ suspend = false }) {
    const sm = useMedia().sm
    if (suspend) throw pending
    return <div>{String(sm)}</div>
  }
  const tree = render(
    <Suspense>
      <Reader />
    </Suspense>
  )
  await act(async () =>
    startTransition(() =>
      tree.rerender(
        <Suspense>
          <Reader suspend />
        </Suspense>
      )
    )
  )
  tree.unmount()
  const before = _mediaListenerStats.notified
  act(() => {
    setMediaState({ sm: true } as any)
    updateMediaListeners()
  })
  expect(_mediaListenerStats.notified).toBe(before)
})
