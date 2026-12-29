import type { ComponentProps, ComponentType } from 'react'
import type { Vector } from '@thestralui/contracts/rendering/vector'

type Shape<
  Name extends keyof Vector,
  Props extends keyof ComponentProps<'svg'>,
> = ComponentType<ComponentProps<Vector[Name]> & Pick<ComponentProps<'svg'>, Props>>

export let Svg: Shape<'Svg', 'onPointerMove' | 'onPointerLeave'>

export let Circle: Shape<'Circle', 'pathLength'>

export let G: Vector['G']

export let Line: Shape<'Line', 'strokeOpacity'>

export let Polygon: Shape<'Polygon', 'fillOpacity'>

export let Polyline: Vector['Polyline']

export let Rect: Vector['Rect']

export let Text: Shape<'Text', 'dominantBaseline'>

export let Path: Shape<'Path', 'strokeOpacity'>

export function bindVector(host: {
  Svg: typeof Svg
  Circle: typeof Circle
  G: typeof G
  Line: typeof Line
  Polygon: typeof Polygon
  Polyline: typeof Polyline
  Rect: typeof Rect
  Text: typeof Text
  Path: typeof Path
}) {
  ;({ Svg, Circle, G, Line, Polygon, Polyline, Rect, Text, Path } = host)
}
