import type {
  LegendListProps,
  LegendListRef,
  NativeScrollEvent,
} from '@legendapp/list/react'
import type { LegendListProps as NativeListProps } from '@legendapp/list/react-native'
import {
  View,
  getTokens,
  useComposedRefs,
  useTheme,
  useThemeName,
} from '@thestralui/core'
import type { ViewStyle } from '@thestralui/react-native-types'
import {
  createElement,
  isValidElement,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type Ref,
  type RefCallback,
} from 'react'

export type FastListRef = Pick<LegendListRef, 'scrollToOffset' | 'scrollToIndex'>

// These fields are present in the recycler's DOM and native scroll events.
type ScrollHandler = (event: {
  nativeEvent: Pick<
    NativeScrollEvent,
    'contentOffset' | 'contentSize' | 'layoutMeasurement'
  >
}) => void

export type FastListProps<Item> = Pick<
  LegendListProps<Item>,
  | 'ListHeaderComponent'
  | 'ListFooterComponent'
  | 'onEndReached'
  | 'onEndReachedThreshold'
  | 'scrollEventThrottle'
  | 'estimatedItemSize'
  | 'getFixedItemSize'
  | 'getItemType'
  | 'extraData'
  | 'horizontal'
  | 'initialScrollAtEnd'
  | 'initialScrollIndex'
  | 'initialScrollOffset'
  | 'snapToIndices'
  | 'keyExtractor'
  | 'showsHorizontalScrollIndicator'
  | 'showsVerticalScrollIndicator'
> &
  Pick<
    NativeListProps<Item>,
    | 'role'
    | 'bounces'
    | 'snapToInterval'
    | 'decelerationRate'
    | 'disableIntervalMomentum'
    | 'onLoad'
    | 'keyboardShouldPersistTaps'
  > & {
    onScroll?: ScrollHandler
    onScrollBeginDrag?: ScrollHandler
    onScrollEndDrag?: ScrollHandler
    onMomentumScrollEnd?: ScrollHandler
    refScrollView?:
      | LegendListProps<Item>['refScrollView']
      | NativeListProps<Item>['refScrollView']
    data: readonly Item[]
    renderItem: NonNullable<LegendListProps<Item>['renderItem']>
    ItemSeparatorComponent?: LegendListProps<Item>['ItemSeparatorComponent'] | null
    style?: CSSProperties & ViewStyle
    dir?: 'ltr' | 'rtl'
    /** For iOS horizontal lists with a separate adjustable pager covering every item.
     * VoiceOver traverses the selected cell's controls, then the pager, with a bounded render window.
     */
    accessibilityPageIndex?: number
    /** Paging controls and edge fades for a horizontal rail on wide pointer-driven web layouts. */
    scrollControls?: {
      previousLabel: string
      nextLabel: string
      /** Reserve a separate row when controls must leave item labels and actions uncovered. */
      placement?: 'overlay' | 'below'
    }
    accessibilityLabel?: string
    indicatorStyle?: 'black' | 'white' | 'default'
    onRefresh?: () => void
    refreshing?: boolean
    ref?: Ref<FastListRef>
  }

function Divider() {
  const theme = useTheme()
  const color = (theme['border-color'] ?? theme.borderColor ?? theme.color)?.get()
  const thickness = getTokens().borderWidth?.[1]?.val ?? 1
  return (
    <View
      aria-hidden
      accessible={false}
      flexShrink={0}
      alignSelf="stretch"
      backgroundColor={color}
      height={thickness}
    />
  )
}

export function useRowHeights() {
  const [height, setHeight] = useState<number>()
  return { height, measure: useMeasureRowHeight(setHeight) }
}

// Track mounted cells, since a recycled slot can change height without changing identity.
export function useMeasureRowHeight(publish: (height: number) => void) {
  const sizes = useRef<Map<object, number>>(null)
  const maximum = useRef(0)
  const pending = useRef(false)
  useLayoutEffect(
    () => () => {
      sizes.current?.clear()
      sizes.current = null
      maximum.current = 0
      pending.current = false
    },
    []
  )
  return useCallback(
    (cell: object, next?: number) => {
      if (next === undefined && !sizes.current) return
      const cells = (sizes.current ??= new Map())
      const previous = cells.get(cell)
      if (previous === next) return
      if (next === undefined) cells.delete(cell)
      else cells.set(cell, next)
      if (next !== undefined && next > maximum.current) {
        maximum.current = next
        publish(next)
      } else if (previous === maximum.current && !pending.current) {
        // A window can release many equal-height cells in one commit.
        pending.current = true
        queueMicrotask(() => {
          if (sizes.current !== cells) return
          pending.current = false
          let tallest = 0
          for (const value of cells.values()) tallest = Math.max(tallest, value)
          if (maximum.current !== tallest) {
            maximum.current = tallest
            publish(tallest)
          }
        })
      }
    },
    [publish]
  )
}

export function measureSupplement(
  slot: FastListProps<unknown>['ListHeaderComponent'],
  wrap: (element: ReactElement) => ReactElement
) {
  if (!slot) return slot
  return wrap(isValidElement(slot) ? slot : createElement(slot as React.ComponentType))
}

export function useListRenderer<Item>(
  renderItem: FastListProps<Item>['renderItem'],
  extraData: unknown,
  getFixedItemSize: FastListProps<Item>['getFixedItemSize']
) {
  // The recycler invalidates cached rows and fixed positions when extraData changes.
  const inputs = useMemo(
    () => ({ renderItem, extraData, getFixedItemSize }),
    [renderItem, extraData, getFixedItemSize]
  )
  const render = useCallback<FastListProps<Item>['renderItem']>(
    (info) =>
      renderItem({
        data: info.data,
        item: info.item,
        type: info.type,
        extraData,
        get index() {
          return info.index
        },
      }),
    [renderItem, extraData]
  )
  return { renderItem: render, extraData: inputs }
}

function isUsableSize(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

export function useListDefaults<Item>(
  {
    ref,
    horizontal,
    ItemSeparatorComponent = horizontal ? undefined : Divider,
    estimatedItemSize,
    getFixedItemSize,
    indicatorStyle,
    ...props
  }: FastListProps<Item>,
  localRef?: Ref<FastListRef>
): Omit<FastListProps<Item>, 'ItemSeparatorComponent' | 'ref'> & {
  ItemSeparatorComponent?: NonNullable<FastListProps<Item>['ItemSeparatorComponent']>
  estimatedItemSize: number
  ref: RefCallback<FastListRef | null>
} {
  const themeName = useThemeName()
  const size: unknown = estimatedItemSize ?? getTokens().size?.[4]?.val
  const { data, getItemType } = props
  const measuredOrFixed = useCallback<
    NonNullable<FastListProps<Item>['getFixedItemSize']>
  >(
    (item, index, type) => {
      const extent = getFixedItemSize?.(item, index, type)
      return isUsableSize(extent) ? extent : undefined
    },
    [getFixedItemSize]
  )
  // The recycler samples at most 20 rows at startup. Recheck small lists on render
  // because a stable callback can read a changing measurement through a ref.
  const fixedSize =
    getFixedItemSize &&
    (data.length > 20 ||
      data.some((item, index) => {
        const extent = getFixedItemSize(item, index, getItemType?.(item, index) ?? '')
        return extent !== undefined && !isUsableSize(extent)
      }))
      ? measuredOrFixed
      : getFixedItemSize
  return {
    ...props,
    showsVerticalScrollIndicator:
      props.showsVerticalScrollIndicator ?? (horizontal ? false : undefined),
    ref: useComposedRefs<FastListRef | null>(ref, localRef),
    horizontal,
    estimatedItemSize: isUsableSize(size) ? size : 44,
    getFixedItemSize: fixedSize,
    ItemSeparatorComponent: ItemSeparatorComponent ?? undefined,
    indicatorStyle: indicatorStyle ?? (themeName.startsWith('dark') ? 'white' : 'black'),
  }
}
