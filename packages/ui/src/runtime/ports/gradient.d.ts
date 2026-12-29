import type { ComponentType } from 'react'
import type { Hosts } from '../../../../contracts/src/rendering/host'

type GradientProps = {
  pointerEvents: 'none'
  configuration: {
    colors: readonly number[]
    positions?: readonly number[]
    start?: readonly number[]
    end?: readonly number[]
  }
}
export function createGradient(
  Gradient: ComponentType<GradientProps>,
  supportsBrush: () => boolean,
  processColor: (color: string) => unknown
): Hosts['platformGradient']
