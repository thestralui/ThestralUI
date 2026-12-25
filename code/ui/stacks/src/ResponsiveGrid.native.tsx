import { stylePieceSymbol, useStyle, type StylePiece } from '@thestralui/core'
import {
  Children,
  Fragment,
  cloneElement,
  isValidElement,
  useState,
  type ReactNode,
} from 'react'
import type { ResponsiveGridProps } from './gridProps'
import { YStack } from './Stacks'

function tracks(children: ReactNode, width: number | '100%'): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement<Record<string, unknown>>(child)) return child
    const props = child.props
    if (child.type === Fragment)
      return cloneElement(child, undefined, tracks(props.children as ReactNode, width))
    const inline = Object.assign({}, ...[props.style].flat(Infinity))
    const position = props.position ?? inline.position
    if (position === 'absolute' || (props.display ?? inline.display) === 'none')
      return child
    // A pressable must own its track. Nesting it in another native view
    // clips hitSlop to that view's bounds and changes pointer targeting.
    if (
      position ||
      props.hitSlop != null ||
      props.onPress ||
      props.onLongPress ||
      props.pointerEvents ||
      inline.pointerEvents
    ) {
      return cloneElement(child, { style: [{ width }, props.style] })
    }
    return (
      <YStack width={width} position="static" pointerEvents="box-none">
        {child}
      </YStack>
    )
  })
}

export function ResponsiveGrid({
  minColumnWidth = 220,
  gap,
  children,
  onLayout,
  ...props
}: ResponsiveGridProps) {
  const [width, setWidth] = useState(0)
  const minimum = Math.max(1, minColumnWidth)
  const supplied = props.style
  const piece =
    supplied && typeof supplied === 'object' && stylePieceSymbol in supplied
      ? (supplied as StylePiece)
      : undefined
  const resolved = useStyle(piece)
  const layers: unknown[] = [resolved ?? supplied]
  const layout: Record<string, unknown> = Object.assign(
    {},
    props,
    ...layers.flat(Infinity)
  )
  const number = (value: unknown) =>
    typeof value === 'number' && Number.isFinite(value) ? value : 0
  const fallback = Math.max(0, number(layout.gap ?? gap ?? 16))
  const spacing = Math.max(0, number(layout.columnGap ?? fallback))
  const padding = layout.paddingHorizontal ?? layout.paddingInline ?? layout.padding
  const insets =
    number(layout.paddingStart ?? layout.paddingLeft ?? padding) +
    number(layout.paddingEnd ?? layout.paddingRight ?? padding) +
    number(layout.borderStartWidth ?? layout.borderLeftWidth ?? layout.borderWidth) +
    number(layout.borderEndWidth ?? layout.borderRightWidth ?? layout.borderWidth)
  const available = Math.max(0, width - insets)
  const columns = Math.max(1, Math.floor((available + spacing) / (minimum + spacing)))
  const cellWidth = width ? (available - spacing * (columns - 1)) / columns : '100%'
  return (
    <YStack
      flexDirection="row"
      flexWrap="wrap"
      gap={fallback}
      {...props}
      onLayout={(event) => {
        setWidth(event.nativeEvent.layout.width)
        onLayout?.(event)
      }}
    >
      {props.asChild || props.passThrough ? children : tracks(children, cellWidth)}
    </YStack>
  )
}
