'use client'

import { getNativeCapabilities } from '@thestralui/constants'
import { useCallback, useLayoutEffect, useMemo, useSyncExternalStore } from 'react'

type MaterialState = {
  sheetStateOwner?: () => number | null
  writeOwnedSheetState?: (owner: number, key: string, value: string | null) => void
  readSheetState?: (key: string) => string | null
  writeSheetState?: (key: string, value: string | null) => void
}

function materialHost(): MaterialState | undefined {
  return getNativeCapabilities().modules.ThestralMaterial
}

function read<T>(host: MaterialState | undefined, key: string): T | null {
  const data = host?.readSheetState?.(key)
  if (!data) return null
  try {
    return JSON.parse(data)
  } catch {
    return null
  }
}

/** Let the root restore a destination before its sheet owner mounts. */
export function hasSheetRestoration(key: string): boolean {
  return process.env.THESTRALUI_TARGET !== 'web' && read(materialHost(), key) !== null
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
  // React can unmount a retiring surface after the replacement Activity
  // becomes current. Bind edits and cleanup to the original task owner.
  const [restored, owner] = useMemo(
    () => [read<T>(host, key), host?.sheetStateOwner?.()] as const,
    [host, key]
  )
  const save = useCallback(
    (value: T | null) => {
      const data = value === null ? null : JSON.stringify(value)
      if (host?.writeOwnedSheetState && host.sheetStateOwner) {
        if (owner != null) host.writeOwnedSheetState(owner, key, data)
      } else {
        host?.writeSheetState?.(key, data)
      }
      observers.get(key)?.forEach((notify) => notify())
    },
    [host, key, owner]
  )
  useLayoutEffect(() => () => save(null), [save])
  return [restored, save] as const
}

// Select the platform hooks once. Hook order is stable on every render.
const usePlatformHasRestoration =
  process.env.THESTRALUI_TARGET === 'web' ? () => false : useTaskHasRestoration
const usePlatformRestoration =
  process.env.THESTRALUI_TARGET === 'web'
    ? <T>() => [null, ignoreSnapshot<T>] as const
    : useTaskRestoration
