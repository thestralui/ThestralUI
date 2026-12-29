import type { ComponentProps, ComponentType } from 'react'
import type { Vector } from '../../../../contracts/src/rendering/vector'

type Shape<
  Name extends keyof Vector,
  Props extends keyof ComponentProps<'svg'>,
> = ComponentType<ComponentProps<Vector[Name]> & Pick<ComponentProps<'svg'>, Props>>

export const Svg: Shape<'Svg', 'onPointerMove' | 'onPointerLeave'>
export const Circle: Shape<'Circle', 'pathLength'>
export const G: Vector['G']
export const Line: Shape<'Line', 'strokeOpacity'>
export const Polygon: Shape<'Polygon', 'fillOpacity'>
export const Polyline: Vector['Polyline']
export const Rect: Vector['Rect']
export const Text: Shape<'Text', 'dominantBaseline'>
export const Path: Shape<'Path', 'strokeOpacity'>
