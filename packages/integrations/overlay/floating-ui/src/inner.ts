import { detectOverflow, offset, type Middleware, type MiddlewareState } from './Floating'

export interface InnerProps {
  listRef: React.RefObject<Array<HTMLElement | null>>
  index: number | null
  offset?: number
  overflowRef: React.RefObject<any>
  onFallbackChange?: null | ((fallback: boolean) => void)
  padding?: number
  minItemsVisible?: number
  referenceOverflowThreshold?: number
  scrollRef?: React.RefObject<HTMLElement | null>
}

function getArgsWithCustomFloatingHeight(state: MiddlewareState, height: number) {
  return {
    ...state,
    rects: {
      ...state.rects,
      floating: {
        ...state.rects.floating,
        height,
      },
    },
  }
}

// The entry supplies the scroll host. Layout reads after apply() must see
// the new height before we decide whether the selected row still fits.
interface ScrollHost {
  topBorder(element: HTMLElement): number
  rowTop(element: HTMLElement): number
  height(element: HTMLElement): number
  visibleHeight(element: HTMLElement): number
  contentHeight(element: HTMLElement): number
  apply(element: HTMLElement, maxHeight: number, scrollTop: number): void
  flush(callback: () => void): void
}

export const alignItem = (props: InnerProps, host: ScrollHost): Middleware => ({
  name: 'inner',
  options: props,
  async fn(state: MiddlewareState) {
    const {
      listRef,
      overflowRef,
      onFallbackChange,
      offset: innerOffset = 0,
      index = 0,
      minItemsVisible = 4,
      referenceOverflowThreshold = 0,
      scrollRef,
      padding = 0,
    } = props

    const {
      rects,
      elements: { floating },
    } = state

    const item = listRef.current?.[index ?? 0]
    const scrollEl = scrollRef?.current || floating

    const floatingTop = host.topBorder(floating)
    const scrollTop = host.topBorder(scrollEl)
    const clientTop = floatingTop || scrollTop
    const floatingIsBordered = floatingTop !== 0
    const scrollElIsBordered = scrollTop !== 0
    const floatingIsScrollEl = floating === scrollEl

    if (!item || index == null) {
      onFallbackChange?.(true)
      return {}
    }

    // use the offset middleware to compute the y position that aligns
    // the selected item's center with the reference's center
    const nextArgs = {
      ...state,
      ...(await offset(
        -host.rowTop(item) -
          host.topBorder(floating) -
          rects.reference.height / 2 -
          host.height(item) / 2 -
          innerOffset
      ).fn(state)),
    }

    const detectOverflowOptions = { padding }

    const overflow = await detectOverflow(
      getArgsWithCustomFloatingHeight(
        nextArgs,
        host.contentHeight(scrollEl) + clientTop + host.topBorder(floating)
      ),
      detectOverflowOptions
    )

    const refOverflow = await detectOverflow(nextArgs, {
      ...detectOverflowOptions,
      elementContext: 'reference',
    })

    const diffY = Math.max(0, overflow.top)
    const isScrollable = host.contentHeight(scrollEl) > host.visibleHeight(scrollEl)
    const rounder = isScrollable ? (v: number) => v : Math.round
    const fullHeight =
      host.contentHeight(scrollEl) +
      ((floatingIsBordered && floatingIsScrollEl) || scrollElIsBordered
        ? clientTop * 2
        : 0)
    const minimumHeight =
      host.height(item) * Math.min(minItemsVisible, listRef.current?.length ?? 0)

    // keep the promised rows visible near a screen edge, moving the list when
    // necessary instead of cropping a list that has room to show them
    const maxHeight = rounder(
      Math.max(
        0,
        Math.min(
          fullHeight,
          fullHeight - overflow.top - overflow.bottom,
          Math.max(minimumHeight, fullHeight - diffY - Math.max(0, overflow.bottom))
        )
      )
    )
    const nextY = Math.min(
      nextArgs.y + diffY,
      nextArgs.y + fullHeight - overflow.bottom - maxHeight
    )

    host.apply(scrollEl, maxHeight, Math.max(0, nextY - nextArgs.y))

    // check if we should fall back to standard positioning
    if (onFallbackChange) {
      const shouldFallback =
        host.height(scrollEl) <
          host.height(item) * Math.min(minItemsVisible, listRef.current?.length ?? 0) -
            1 ||
        refOverflow.top >= -referenceOverflowThreshold ||
        refOverflow.bottom >= -referenceOverflowThreshold

      host.flush(() => onFallbackChange(shouldFallback))
    }

    if (overflowRef) {
      overflowRef.current = await detectOverflow(
        getArgsWithCustomFloatingHeight(
          { ...nextArgs, y: nextY },
          host.height(scrollEl) + clientTop + host.topBorder(floating)
        ),
        detectOverflowOptions
      )
    }

    return {
      y: nextY,
    }
  },
})
