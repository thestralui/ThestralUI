import { View } from '../../../styling/types/native-view'
import { getTokens } from '../../../styling/config'
import { useComposedRefs } from '../../../runtime/refs'
import { useTheme } from '../../../styling/theme/useTheme'
import { useThemeName } from '../../../styling/theme/useThemeName'
import type {
  FastListRef,
  ListRef,
  RecyclerProps,
  RowProps,
  ScrollHost,
  WebRenderer,
} from './fast-list.types'
import type {
  ScrollViewInstance,
  ScrollViewProps,
  ViewStyle,
} from '../../../styling/types/native'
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

type ScrollOptions = Pick<
  ScrollViewProps,
  | 'role'
  | 'bounces'
  | 'snapToInterval'
  | 'decelerationRate'
  | 'disableIntervalMomentum'
  | 'keyboardShouldPersistTaps'
  | 'contentInsetAdjustmentBehavior'
>
export type NativeListProps<Item> = RecyclerProps<Item> &
  ScrollOptions &
  Pick<
    ScrollViewProps,
    | 'style'
    | 'contentContainerStyle'
    | 'onLayout'
    | 'onContentSizeChange'
    | 'accessibilityLabel'
    | 'indicatorStyle'
  > & {
    ref: RefCallback<ListRef>
    refScrollView?: RefCallback<unknown>
    onRefresh?: () => void
    refreshing?: boolean
    alignItemsAtEnd?: boolean
    showImmediately?: boolean
    onReady?: () => void
    alwaysRender?: { top: number } | { indices: number[] }
    ListHeaderComponentStyle?: ViewStyle
    ListFooterComponentStyle?: ViewStyle
    maintainVisibleContentPosition?: false
  }

export type NativeRenderer = {
  List: <Item>(props: NativeListProps<Item>) => ReactElement | null
  useIsLastItem(): boolean
  observeScrollRequests(
    handle: ListRef,
    claim: (offset?: number) => void,
    verifyFirstIndex: boolean
  ): ListRef
}

export type FastListProps<Item> = Omit<RowProps<Item>, 'ItemSeparatorComponent'> &
  ScrollOptions & {
    renderList: WebRenderer | NativeRenderer
    refScrollView?: Ref<ScrollHost> | Ref<ScrollViewInstance>
    ItemSeparatorComponent?: RowProps<Item>['ItemSeparatorComponent'] | null
    style?: CSSProperties & ViewStyle
    dir?: 'ltr' | 'rtl'
    /** For native horizontal lists with a separate adjustable pager covering every item.
     * The reader traverses the selected cell’s controls, then the pager, with a bounded render window.
     */
    accessibilityPageIndex?: number
    /** Size an Android horizontal pager to this full-width item. Omit while
     * dragging to accommodate every mounted page. Fixed heights take precedence.
     */
    autoHeightPageIndex?: number
    /** On Android, use the native horizontal scroll actions to traverse a fixed-width
     * rail one window at a time. For a bounded rail or tab strip, supply its page
     * size to keep the current page in reading order during touch passthrough.
     * A longer dataset falls back to the normal reader policy.
     */
    accessibilityScrollMode?: 'all' | 'window' | { pageSize: number }
    /** Reveal the selected Android tab on selection changes, preserving manual scrolling. */
    selectedTabIndex?: number
    /** Logical scroll offset for a measured group containing the selected Android tab.
     * Applied on selection or geometry changes. Manual scrolling remains free.
     */
    selectedTabOffset?: number
    /** Non-interactive content shown until an Android horizontal list has laid out its initial page. */
    loadingPlaceholder?: ReactElement
    /** Keep the Android preview until the initial cell reports a display or error.
     * Omit for synchronous content. Release on a page change or a manual drag.
     */
    initialContentReady?: boolean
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

export function TrailingSeparator<Item>({
  component: Separator,
  item,
  renderList,
}: {
  component: NonNullable<FastListProps<Item>['ItemSeparatorComponent']>
  item: Item
  renderList: FastListProps<Item>['renderList']
}) {
  const { useIsLastItem } = renderList
  return useIsLastItem() ? null : <Separator leadingItem={item} />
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
export function useMeasureRowHeight(
  publish: (height: number) => void,
  recyclerKey?: string
) {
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
    // An Android reader can replace the entire recycler. Discard its
    // pending detachments without publishing an empty intermediate row.
    [recyclerKey]
  )
  return useCallback(
    (cell: object, next?: number) => {
      if (next === undefined && !sizes.current) return
      // Accept a measured zero from the replacement recycler as well.
      const first = recyclerKey !== undefined && !sizes.current
      const cells = (sizes.current ??= new Map())
      const previous = cells.get(cell)
      if (previous === next) return
      if (next === undefined) cells.delete(cell)
      else cells.set(cell, next)
      if (next !== undefined && (first || next > maximum.current)) {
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
    [publish, recyclerKey]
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
): {
  renderItem: FastListProps<Item>['renderItem']
  extraData: {
    renderItem: FastListProps<Item>['renderItem']
    extraData: unknown
    getFixedItemSize: FastListProps<Item>['getFixedItemSize']
  }
} {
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
