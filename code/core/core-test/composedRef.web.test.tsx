process.env.THESTRALUI_TARGET = 'web'

import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { act, render } from '@testing-library/react'
import { createRef, StrictMode, useLayoutEffect, useState } from 'react'
import { describe, expect, test } from 'vitest'

import {
  type ThestralUIElement,
  ThestralUIProvider,
  View,
  createThestralUI,
} from '@thestralui/core'

const conf = createThestralUI(getDefaultThestralUIConfig())

/**
 * Regression for GitHub issue #4031.
 *
 * createComponent caches the composed ref on stateRef so the host isn't detached
 * and reattached every render. The cached callback used to close over the
 * forwardedRef from the first render forever, so a parent that swaps ref identity
 * (which is what react-hook-form does when it re-registers a field after
 * reset()) never received the node again, and setFocus()/shouldFocusError silently
 * stopped working.
 *
 * Every case runs in StrictMode too. StrictMode double-invokes render, so any
 * handover that compares against a "previous" value written during render reads
 * back its own write on the second pass and bails: green here, broken for
 * anyone running StrictMode in dev.
 */

const modes = [
  ['plain', ({ children }: { children: React.ReactNode }) => <>{children}</>],
  ['strict', StrictMode],
] as const

describe.each(modes)('composed ref (%s)', (_name, Mode) => {
  test('a swapped forwarded ref receives the host node', () => {
    const first = createRef<ThestralUIElement>()
    const second = createRef<ThestralUIElement>()

    let swap: () => void = () => {}

    function Test() {
      const [useSecond, setUseSecond] = useState(false)
      useLayoutEffect(() => {
        swap = () => setUseSecond(true)
      }, [])
      return (
        <ThestralUIProvider config={conf} defaultTheme="light">
          <View ref={useSecond ? second : first} />
        </ThestralUIProvider>
      )
    }

    render(
      <Mode>
        <Test />
      </Mode>
    )
    expect(first.current).not.toBe(null)

    act(() => swap())

    // the newly passed ref must hold the node...
    expect(second.current).not.toBe(null)
    // ...and the one that was swapped out must be released
    expect(first.current).toBe(null)
  })

  test('a swapped callback ref is invoked with the host node', () => {
    const calls: Array<['a' | 'b', boolean]> = []
    const refA = (node: ThestralUIElement | null) => {
      calls.push(['a', !!node])
    }
    const refB = (node: ThestralUIElement | null) => {
      calls.push(['b', !!node])
    }

    let swap: () => void = () => {}

    function Test() {
      const [useB, setUseB] = useState(false)
      useLayoutEffect(() => {
        swap = () => setUseB(true)
      }, [])
      return (
        <ThestralUIProvider config={conf} defaultTheme="light">
          <View ref={useB ? refB : refA} />
        </ThestralUIProvider>
      )
    }

    render(
      <Mode>
        <Test />
      </Mode>
    )
    expect(calls).toContainEqual(['a', true])

    act(() => swap())

    expect(calls).toContainEqual(['a', false])
    expect(calls).toContainEqual(['b', true])
  })

  test('a stable forwarded ref is not detached on re-render', () => {
    // the cache exists so react doesn't tear the host off and reattach it every
    // render, so the handover must only fire when the ref identity actually changes
    const calls: boolean[] = []
    const ref = (node: ThestralUIElement | null) => {
      calls.push(!!node)
    }

    let rerender: () => void = () => {}

    function Test() {
      const [, setTick] = useState(0)
      useLayoutEffect(() => {
        rerender = () => setTick((t) => t + 1)
      }, [])
      return (
        <ThestralUIProvider config={conf} defaultTheme="light">
          <View ref={ref} />
        </ThestralUIProvider>
      )
    }

    render(
      <Mode>
        <Test />
      </Mode>
    )
    const afterMount = [...calls]

    act(() => rerender())
    act(() => rerender())

    // strictmode does its own mount/unmount/remount cycle, so pin that the
    // re-renders added nothing rather than pinning an absolute call count
    expect(calls).toEqual(afterMount)
  })
})
