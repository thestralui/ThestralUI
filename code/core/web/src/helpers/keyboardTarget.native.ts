import { getNativeCapabilities } from '@thestralui/constants'
import { useEvent } from '@thestralui/use-event'
import { useCallback, useLayoutEffect, useRef } from 'react'
import { findNodeHandle } from 'react-native'
import type { TargetKey } from './keyboardTarget'

let targetSequence = 0

// Register the actual painted host. A second React view would change Yoga's
// measurements, including compact thumb hit targets and connected tab borders.
export function useKeyboardTarget(
  host: unknown,
  axis: string,
  observe: boolean,
  onKey: (event: TargetKey) => void
): () => void {
  const binding = useRef<number | undefined>(undefined)
  const bridge = getNativeCapabilities().modules.ThestralBehaviours
  const invoke = useEvent(onKey)
  useLayoutEffect(() => {
    if (!host || !bridge?.registerKeyboardTarget) return
    const tag = findNodeHandle(host as Parameters<typeof findNodeHandle>[0])
    if (tag == null) return
    const id = ++targetSequence
    binding.current = id
    const sub = bridge.addListener(
      'onKeyboardTarget',
      (event: TargetKey & { binding: number }) => {
        if (event.binding === id && binding.current === id && event.focusedTag === tag)
          invoke(event)
      }
    )
    // Fabric may retire the host before the UI-thread registration resolves.
    void bridge.registerKeyboardTarget(tag, id, axis, observe).catch(() => {
      if (binding.current === id) binding.current = undefined
      sub.remove()
    })
    return () => {
      binding.current = undefined
      sub.remove()
      void bridge.releaseKeyboardTarget(id)
    }
  }, [host, axis, observe, bridge, invoke])
  return useCallback(() => {
    if (binding.current != null) void bridge.focusKeyboardTarget(binding.current)
  }, [bridge])
}
