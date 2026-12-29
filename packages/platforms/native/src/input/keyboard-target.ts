import { useCallback, useLayoutEffect, useRef } from 'react'
import type { TargetKey } from '../../../../contracts/src/input/hardware-keys'

interface KeyboardTargets {
  registerKeyboardTarget?(
    tag: number,
    binding: number,
    axis: string,
    observe: boolean
  ): Promise<void>
  releaseKeyboardTarget(binding: number): void
  focusKeyboardTarget(binding: number): void
  addListener(
    name: 'onKeyboardTarget',
    listener: (event: TargetKey & { binding: number }) => void
  ): { remove(): void }
}

// IDs are meaningful only to the bridge which registered the target.
const sequences = new WeakMap<KeyboardTargets, number>()
// Register the actual painted host. A second React view would change Yoga's
// measurements, including compact thumb hit targets and connected tab borders.
export function useNativeKeyboardTarget(
  bridge: KeyboardTargets | undefined,
  findNodeHandle: (node: unknown) => number | null | undefined,
  host: unknown,
  axis: string,
  observe: boolean,
  invoke: (event: TargetKey) => void
): () => void {
  const binding = useRef<number | undefined>(undefined)
  useLayoutEffect(() => {
    if (!host || !bridge?.registerKeyboardTarget) return
    const tag = findNodeHandle(host)
    if (tag == null) return
    const id = (sequences.get(bridge) ?? 0) + 1
    sequences.set(bridge, id)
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
  }, [host, axis, observe, bridge, invoke, findNodeHandle])
  return useCallback(() => {
    if (binding.current != null) void bridge?.focusKeyboardTarget(binding.current)
  }, [bridge])
}
