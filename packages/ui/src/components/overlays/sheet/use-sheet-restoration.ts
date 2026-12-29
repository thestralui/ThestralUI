'use client'

import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { useCallback, useLayoutEffect, useMemo, useSyncExternalStore } from 'react'

import { openSheetSnapshot, readSheetSnapshot } from '../../../runtime/ports/restoration'

function materialHost() {
  return getNativeCapabilities().modules.ThestralMaterial
}

/** Let the root restore a destination before its sheet owner mounts. */
export function hasSheetRestoration(key: string): boolean {
  return (
    process.env.THESTRALUI_TARGET !== 'web' &&
    readSheetSnapshot(materialHost(), key) !== null
  )
}

const observers = new Map<string, Set<() => void>>()

/** Keep navigation behind a restoring Android sheet out of the focus order.
 * Observe the actual task value, including writes rejected by a stale owner.
 */
export function useHasSheetRestoration(key: string): boolean {
  return usePlatformHasRestoration(key)
}

function useTaskHasRestoration(key: string) {
  const subscribe = useCallback(
    (notify: () => void) => {
      const listeners = observers.get(key) ?? new Set<() => void>()
      observers.set(key, listeners)
      listeners.add(notify)
      return () => {
        listeners.delete(notify)
        if (!listeners.size) observers.delete(key)
      }
    },
    [key]
  )
  return useSyncExternalStore(
    subscribe,
    () => hasSheetRestoration(key),
    () => false
  )
}

// Browser sessions do not have an Android task, an owner or a snapshot.
function ignoreSnapshot<T>(_value: T | null): void {}

/**
 * Read an editor's initial Android task snapshot and record subsequent changes.
 * Use a stable, screen-specific key and small JSON values, never credentials or
 * payment details. Pass null on dismissal. Other hosts start without a snapshot.
 */
export function useSheetRestoration<T>(
  key: string
): readonly [T | null, (value: T | null) => void] {
  return usePlatformRestoration<T>(key)
}

function useTaskRestoration<T>(key: string) {
  const host = materialHost()
  const snapshot = useMemo(() => openSheetSnapshot<T>(host, key), [host, key])
  const save = useCallback(
    (value: T | null) => {
      snapshot.save(value)
      observers.get(key)?.forEach((notify) => notify())
    },
    [snapshot, key]
  )
  useLayoutEffect(() => () => save(null), [save])
  return [snapshot.restored, save] as const
}

// Select the platform hooks once. Hook order is stable on every render.
const usePlatformHasRestoration =
  process.env.THESTRALUI_TARGET === 'web' ? () => false : useTaskHasRestoration
const usePlatformRestoration =
  process.env.THESTRALUI_TARGET === 'web'
    ? <T>() => [null, ignoreSnapshot<T>] as const
    : useTaskRestoration
