import { Children, type ReactNode } from 'react'
import { View } from '../../navigation/navigation-stack/navigation-primitives'
import { halfExtent } from '../../navigation/navigation-stack/navigation-stack.model'
/** Bound expanded native hit regions to each row, including its share of the inter-row space. */
export function DisclosureRows({
  children,
  spacing = 4,
  rowSpacing,
  wrap = false,
}: {
  children: ReactNode
  spacing?: number
  /** Vertical gap for wrapped lines when each action already reserves a full touch target. */
  rowSpacing?: number
  /** Allow complete actions to share a line when there is room for their touch targets. */
  wrap?: boolean
}) {
  return (
    <View
      style={
        wrap
          ? {
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: spacing,
              ...(rowSpacing != null && { rowGap: rowSpacing }),
              alignItems: 'center',
            }
          : undefined
      }
    >
      {Children.map(children, (child) => (
        <View
          collapsable={false}
          style={
            wrap
              ? { overflow: 'hidden', maxWidth: '100%' }
              : { overflow: 'hidden', paddingVertical: halfExtent(spacing) }
          }
        >
          {child}
        </View>
      ))}
    </View>
  )
}
