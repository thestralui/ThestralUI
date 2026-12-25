import { nativeControlView } from '@thestralui/native'
import { getNativeCapabilities } from '@thestralui/web'
import { processColor } from 'react-native'

const Gradient = nativeControlView('Gradient')

export function platformGradient(
  props: object,
  colors: readonly string[],
  locations?: readonly number[] | null,
  start?: readonly number[],
  end?: readonly number[]
) {
  if (
    colors.length < 2 ||
    !getNativeCapabilities().modules.ThestralComponents?.linearBrush
  )
    return null
  if (locations && locations.length !== colors.length) return null
  const stops = colors.map((color) => processColor(color))
  if (stops.some((color) => typeof color !== 'number')) return null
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
