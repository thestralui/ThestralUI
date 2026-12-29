import type { TargetKey } from '../../../../contracts/src/input/hardware-keys'
export const useKeyboardTarget: (
  host: unknown,
  axis: string,
  observe: boolean,
  onKey: (event: TargetKey) => void
) => () => void
