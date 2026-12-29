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
) {
  return function platformGradient(
    ...[props, colors, locations, start, end]: Parameters<Hosts['platformGradient']>
  ) {
    if (colors.length < 2 || !supportsBrush()) return null
    if (locations && locations.length !== colors.length) return null
    const stops = colors.map((color) => processColor(color))
    if (!stops.every((color) => typeof color === 'number')) return null
    return (
      <Gradient
        {...props}
        pointerEvents="none"
        configuration={{
          colors: stops,
          positions: locations?.map((value) => Math.max(0, Math.min(1, value))),
          start,
          end,
        }}
      />
    )
  }
}
