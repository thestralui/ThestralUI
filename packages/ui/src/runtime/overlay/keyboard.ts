import type { TargetKey } from '@thestralui/contracts/input/hardware-keys'

export let useKeyboardTarget: (
  host: unknown,
  axis: string,
  observe: boolean,
  onKey: (event: TargetKey) => void
) => () => void

export function bindRuntimeOverlayKeyboard(host: {
  useKeyboardTarget: typeof useKeyboardTarget
}) {
  ;({ useKeyboardTarget } = host)
}
