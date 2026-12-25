import { Children, useState } from 'react'
import type { ResponsiveGridProps } from './gridProps'
import { YStack } from './Stacks'

export function ResponsiveGrid({
  minColumnWidth = 220,
  gap = 16,
  children,
  onLayout,
  ...props
}: ResponsiveGridProps) {
  const [width, setWidth] = useState(0)
  const minimum = Math.max(1, minColumnWidth)
  const spacing = Math.max(0, gap)
  const columns = Math.max(1, Math.floor((width + spacing) / (minimum + spacing)))
  const cellWidth = width ? (width - spacing * (columns - 1)) / columns : '100%'
  return (
    <YStack
      {...props}
      flexDirection="row"
      flexWrap="wrap"
      gap={spacing}
      onLayout={(event) => {
        setWidth(event.nativeEvent.layout.width)
        onLayout?.(event)
      }}
    >
      {props.asChild
        ? children
        : Children.map(children, (child) =>
            child == null ? null : <YStack width={cellWidth}>{child}</YStack>
          )}
    </YStack>
  )
}
