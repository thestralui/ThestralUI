/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */

import { renderHook } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { useStable } from '..'

describe('useStable', () => {
  test('correctly sets the initial value', () => {
    const { result } = renderHook(() => useStable(() => 5))
    expect(result.current).toBe(5)
  })

  test('does not change the value', () => {
    const { result, rerender } = renderHook((value: number) => useStable(() => value), {
      initialProps: 0,
    })
    expect(result.current).toBe(0)
    rerender(1)
    expect(result.current).toBe(0)
  })

  test('only calls the callback once', () => {
    let counter = 0
    const initialValueCallback = () => counter++
    const { rerender } = renderHook(() => useStable(initialValueCallback))
    expect(counter).toBe(1)
    rerender()
    expect(counter).toBe(1)
  })

  test('initializes once in Strict Mode even if the result is undefined', () => {
    const initialize = vi.fn(() => undefined)
    const { result, rerender } = renderHook(() => useStable(initialize), {
      reactStrictMode: true,
    })
    expect(initialize).toHaveBeenCalledTimes(1)
    rerender()
    expect(result.current).toBeUndefined()
    expect(initialize).toHaveBeenCalledTimes(1)
  })

  test('does not change the value if the callback initially returns null', () => {
    const { result, rerender } = renderHook(
      (value: number | null) => useStable(() => value),
      { initialProps: null as number | null }
    )
    expect(result.current).toBe(null)
    rerender(1)
    expect(result.current).toBe(null)
  })
})
