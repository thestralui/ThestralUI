import type { ComponentType } from 'react'
import type { Hosts } from '@thestralui/contracts/rendering/host'

type GradientProps = {
  pointerEvents: 'none'
  configuration: {
    colors: readonly number[]
    positions?: readonly number[]
    start?: readonly number[]
    end?: readonly number[]
  }
}

export let createGradient: (
  Gradient: ComponentType<GradientProps>,
  supportsBrush: () => boolean,
  processColor: (color: string) => unknown
) => Hosts['platformGradient']

export function bindGradient(host: { createGradient: typeof createGradient }) {
  ;({ createGradient } = host)
}
