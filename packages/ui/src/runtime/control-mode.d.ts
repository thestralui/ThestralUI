import type { NativeControl } from '../../../core/src/controls/decide'
export type { NativeControl }

export function guardDrawnControl(
  name: NativeControl,
  implementation: string,
  mode: 'native' | 'same-style'
): boolean
