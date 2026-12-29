import { View } from '../../../styling/types/native-view'
import { useComposedRefs } from '../../../runtime/refs'
import { type ThestralUIElement } from '../../../styling/types/types'
import {
  Children,
  Fragment,
  cloneElement,
  isValidElement,
  useState,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from 'react'
import {
  StyleSheet,
  View as NativeView,
  type ViewProps,
} from '../../../styling/ports/native-host'
import { fitVisibleItems } from './grid.model'
import type { ResponsiveGridProps } from './grid-props'
import { YStack } from '../stack/stack.parts'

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
    // Yoga stretches the wrapper to the row height. Let an unsized card
    // fill that wrapper without replacing the caller's own dimensions.
    const fill =
      props.height == null &&
      inline.height == null &&
      props.flex == null &&
      inline.flex == null &&
      props.flexGrow == null &&
      inline.flexGrow == null
    return (
      <YStack width={width} position="static" pointerEvents="box-none">
        {fill ? cloneElement(child, { style: [{ flexGrow: 1 }, props.style] }) : child}
      </YStack>
    )
  })
}

// Read the same style Yoga receives, after the frame has resolved responsive
// values, token lengths, shorthands and inline style precedence.
function GridFrame({
  minimum,
  hostRender,
  ref,
  children,
  onLayout,
  ...props
}: ViewProps & {
  minimum: number
  ref?: React.Ref<ThestralUIElement>
  hostRender?: ResponsiveGridProps['render']
}) {
  const layout = StyleSheet.flatten(props.style) ?? {}
  const host = useRef<ThestralUIElement>(null)
  const composedRef = useComposedRefs(host, ref)
  const [measurement, setMeasurement] = useState<{
    width: number
    basis: unknown
    confirmed: boolean
  }>()
  const basis = layout.width
  const current = measurement?.basis === basis ? measurement : undefined
  const width = current?.width ?? (typeof basis === 'number' ? basis : 0)
  const confirmed = current?.confirmed ?? typeof basis === 'number'
  // Fabric rounds offsetWidth but excludes transforms. The rectangle can supply
  // the missing fraction only if it agrees with that unscaled layout box.
  useLayoutEffect(() => {
    const node = host.current as {
      offsetWidth?: number
      getBoundingClientRect?: () => { width: number }
    } | null
    const rounded = node?.offsetWidth
    if (rounded == null || !(rounded > 0)) return
    if (confirmed && Math.round(width) === rounded) return
    const rect = node?.getBoundingClientRect?.().width
    const next = rect != null && Math.round(rect) === rounded ? rect : rounded
    if (next !== width) setMeasurement({ width: next, basis, confirmed: false })
  }, [basis, width, confirmed, props.style, children])
  const number = (value: unknown) => {
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (typeof value === 'string' && value.endsWith('%')) {
      const percent = Number(value.slice(0, -1))
      if (Number.isFinite(percent)) return (percent * width) / 100
    }
    return 0
  }
  const spacing = Math.max(0, number(layout.columnGap ?? layout.gap))
  const padding = layout.paddingHorizontal ?? layout.paddingInline ?? layout.padding
  const insets =
    number(layout.paddingStart ?? layout.paddingLeft ?? padding) +
    number(layout.paddingEnd ?? layout.paddingRight ?? padding) +
    number(layout.borderStartWidth ?? layout.borderLeftWidth ?? layout.borderWidth) +
    number(layout.borderEndWidth ?? layout.borderRightWidth ?? layout.borderWidth)
  const available = Math.max(0, width - insets)
  const columns = Math.max(1, fitVisibleItems(available, minimum, spacing).count)
  const cellWidth = width ? (available - spacing * (columns - 1)) / columns : '100%'
  const Host: React.ElementType = hostRender ? View : NativeView
  return (
    <Host
      {...props}
      ref={composedRef}
      {...(hostRender && { render: hostRender })}
      onLayout={(event: Parameters<NonNullable<ViewProps['onLayout']>>[0]) => {
        const next = event.nativeEvent.layout.width
        if (!confirmed || next !== width)
          setMeasurement({ width: next, basis, confirmed: true })
        onLayout?.(event)
      }}
    >
      {tracks(children, cellWidth)}
    </Host>
  )
}

export function ResponsiveGrid({
  minColumnWidth = 220,
  gap = 16,
  render,
  ...props
}: ResponsiveGridProps) {
  return (
    <YStack
      flexDirection="row"
      flexWrap="wrap"
      gap={Math.max(0, gap)}
      {...props}
      render={
        props.asChild || props.passThrough ? (
          render
        ) : (
          <GridFrame minimum={Math.max(1, minColumnWidth)} hostRender={render} />
        )
      }
    />
  )
}
