import type { ComponentType, ReactNode } from 'react'
import type { Controls } from '../../../../contracts/src/system-ui/controls'
export const controlHost: Controls['controlHost']
export function nativeControlView<Props extends object>(
  name: string
): ComponentType<Props>
export function controlText(node: ReactNode): string
