'use client'

// adopted from https://github.com/franciscop/use-async/blob/master/src/index.js

import { useEffect, useLayoutEffect } from 'react'
import {
  AbortError,
  createCancellation,
  type CancellationSignal,
  type bindRuntimeCancellation,
} from '../../runtime/cancellation'

type CancellationHost = Parameters<typeof bindRuntimeCancellation>[0]
type Cleanup = () => void

export type AsyncEffectCallback = (
  signal: CancellationSignal,
  ...deps: any[]
) => Promise<Cleanup | void> | void

export function useAsyncEffect(cb: AsyncEffectCallback, deps: any[] = []): void {
  useAsyncEffectOfType(useEffect, cb, deps)
}

export function useAsyncLayoutEffect(cb: AsyncEffectCallback, deps: any[] = []): void {
  useAsyncEffectOfType(useLayoutEffect, cb, deps)
}

export function useAsyncEffectOfType(
  type: Function,
  cb: AsyncEffectCallback,
  deps: any[] = []
): void {
  runEffect(type, cb, deps, createCancellation, AbortError)
}

// Standalone hooks have a host before the renderer installs the internal ports.
export function createAsyncEffect(host: CancellationHost) {
  return function useHostedEffect(type: Function, cb: AsyncEffectCallback, deps: any[]) {
    runEffect(type, cb, deps, host.createCancellation, host.AbortError)
  }
}

function runEffect(
  type: Function,
  cb: AsyncEffectCallback,
  deps: any[],
  createCancellation: CancellationHost['createCancellation'],
  AbortError: CancellationHost['AbortError']
) {
  type(() => {
    const controller = createCancellation()
    const signal = controller.signal

    // wrap in try in case its not async (for simple use cases)
    try {
      const value = cb(signal, ...deps)

      Promise.resolve(value)
        .then(async (res) => {
          if (res && typeof res === 'function') {
            if (signal.aborted) return res()
            signal.addEventListener('abort', res)
          }
        })
        .catch(handleError)
    } catch (error) {
      handleError(error)
    }

    function handleError(error: any) {
      if (error instanceof AbortError) return null

      // JS handles aborting a promise as an error. Thus, ignore them since they're a normal part
      // of the expected async workflow
      if (typeof error === 'object' && error.name === 'AbortError') {
        return null
      }

      // Real errors, bubble it up since the CB is expected to handle the
      // errors by itself, so this is like a "fatal error" that should've
      // been handled by the devs
      throw error
    }

    return () => {
      if (signal.aborted) return
      controller.abort()
    }
  }, deps)
}
