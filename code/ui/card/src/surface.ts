import type { FlatStyleValue } from '@thestralui/web'
import type { CardProps } from './Card'

export type SurfaceCardProps = Omit<CardProps, 'variant' | 'rounded'> & {
  filled?: FlatStyleValue<boolean>
  rounded?: boolean
  elevated?: FlatStyleValue<boolean>
  outlined?: FlatStyleValue<boolean>
  interactive?: FlatStyleValue<boolean>
}

export function getSurfaceCardProps(_props: SurfaceCardProps): CardProps | null {
  return null
}

export function getSurfaceFill(
  _props: SurfaceCardProps
): `${string} dark:${string}` | undefined {
  return undefined
}
