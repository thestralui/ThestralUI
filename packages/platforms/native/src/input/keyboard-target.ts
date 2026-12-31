import type { BridgeOwner } from '@thestralui/contracts/system-ui/controls'
import { useCallback, useLayoutEffect, useRef } from 'react'
import type { TargetKey } from '@thestralui/contracts/input/hardware-keys'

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

// Register the actual painted host. A second React view would change Yoga's
// measurements, including compact thumb hit targets and connected tab borders.
export function useNativeKeyboardTarget(
  bridge: KeyboardTargets | undefined,
  findNodeHandle: (node: unknown) => number | null | undefined,
  host: unknown,
  axis: string,
  observe: boolean,
  invoke: (event: TargetKey) => void,
  owner: BridgeOwner
): () => void {
  const binding = useRef<number | undefined>(undefined)
  useLayoutEffect(() => {
    if (!host || !bridge?.registerKeyboardTarget) return
    const tag = findNodeHandle(host)
    if (tag == null) return
    const id = owner.next(bridge)
    binding.current = id
    const sub = bridge.addListener(
      'onKeyboardTarget',
      (event: TargetKey & { binding: number }) => {
        if (event.binding === id && binding.current === id && event.focusedTag === tag)
          invoke(event)
      }
    )
    const release = owner.track(() => {
      if (binding.current === id) binding.current = undefined
      sub.remove()
      void bridge.releaseKeyboardTarget(id)
    })
    // Fabric may retire the host before the UI-thread registration resolves.
    void bridge.registerKeyboardTarget(tag, id, axis, observe).catch(release)
    return release
  }, [owner, host, axis, observe, bridge, invoke, findNodeHandle])
  return useCallback(() => {
    if (binding.current != null) void bridge?.focusKeyboardTarget(binding.current)
  }, [bridge])
}
