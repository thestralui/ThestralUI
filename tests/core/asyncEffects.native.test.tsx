import { renderHook } from '@testing-library/react-native'
import { currentRuntime } from '@thestralui/ui/runtime/runtime'
import { useEffect } from 'react'
import {
  useAsyncEffect,
  useAsyncEffectOfType,
  useAsyncLayoutEffect,
} from 'thestralui/hooks'
import { useAsyncEffect as useUnstyledEffect } from 'thestralui/unstyled'
import { expect, test, vi } from 'vitest'

test('public async hooks abort and clean up before native setup', async () => {
  expect(currentRuntime()?.config).toBeUndefined()
  const aborted = vi.fn()
  const cleanup = vi.fn()
  const run: Parameters<typeof useAsyncEffect>[0] = async (signal, name) => {
    expect(signal.aborted).toBe(false)
    signal.addEventListener('abort', () => aborted(name))
    return () => cleanup(name, signal.aborted)
  }
  const { unmount } = renderHook(() => {
    useAsyncEffect(run, ['effect'])
    useAsyncLayoutEffect(run, ['layout'])
    useAsyncEffectOfType(useEffect, run, ['custom'])
  })
  await Promise.resolve()
  expect(aborted).not.toHaveBeenCalled()
  expect(cleanup).not.toHaveBeenCalled()
  unmount()
  expect(aborted).toHaveBeenCalledTimes(3)
  expect(cleanup).toHaveBeenCalledTimes(3)
  for (const name of ['effect', 'layout', 'custom']) {
    expect(aborted).toHaveBeenCalledWith(name)
    expect(cleanup).toHaveBeenCalledWith(name, true)
  }
})

test('a late async cleanup runs once after unmount', async () => {
  expect(currentRuntime()?.config).toBeUndefined()
  const cleanup = vi.fn()
  let finish!: (cleanup: () => void) => void
  const pending = new Promise<() => void>((resolve) => {
    finish = resolve
  })
  const { unmount } = renderHook(() => useUnstyledEffect(() => pending))
  unmount()
  expect(cleanup).not.toHaveBeenCalled()
  finish(cleanup)
  await pending
  expect(cleanup).toHaveBeenCalledTimes(1)
})
