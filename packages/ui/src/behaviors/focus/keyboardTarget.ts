import type { TargetKey } from '../../../../contracts/src/input/hardware-keys'

type Target = (
  host: unknown,
  axis: string,
  observe: boolean,
  onKey: (event: TargetKey) => void
) => () => void

type Listener = Parameters<Target>[3]

export function bindKeyboardTarget(
  useTarget: Target,
  useEvent: (listener: Listener) => Listener
): Target {
  return function useKeyboardTarget(host, axis, observe, onKey) {
    return useTarget(host, axis, observe, useEvent(onKey))
  }
}
