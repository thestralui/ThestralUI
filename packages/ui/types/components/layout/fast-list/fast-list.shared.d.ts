import type { FastListRef, ListRef, RecyclerProps, RowProps, ScrollHost, WebRenderer } from './fast-list.types.js';
import type { ScrollViewInstance, ScrollViewProps, ViewStyle } from '../../../styling/types/native/index.js';
import { type CSSProperties, type ReactElement, type Ref, type RefCallback } from 'react';
type ScrollOptions = Pick<ScrollViewProps, 'role' | 'bounces' | 'snapToInterval' | 'decelerationRate' | 'disableIntervalMomentum' | 'keyboardShouldPersistTaps' | 'contentInsetAdjustmentBehavior'>;
export type NativeListProps<Item> = RecyclerProps<Item> & ScrollOptions & Pick<ScrollViewProps, 'style' | 'contentContainerStyle' | 'onLayout' | 'onContentSizeChange' | 'accessibilityLabel' | 'indicatorStyle'> & {
    ref: RefCallback<ListRef>;
    refScrollView?: RefCallback<unknown>;
    onRefresh?: () => void;
    refreshing?: boolean;
    alignItemsAtEnd?: boolean;
    showImmediately?: boolean;
    onReady?: () => void;
    alwaysRender?: {
        top: number;
    } | {
        indices: number[];
    };
    ListHeaderComponentStyle?: ViewStyle;
    ListFooterComponentStyle?: ViewStyle;
    maintainVisibleContentPosition?: false;
};
export type NativeRenderer = {
    List: <Item>(props: NativeListProps<Item>) => ReactElement | null;
    useIsLastItem(): boolean;
    observeScrollRequests(handle: ListRef, claim: (offset?: number) => void, verifyFirstIndex: boolean): ListRef;
};
export type FastListProps<Item> = Omit<RowProps<Item>, 'ItemSeparatorComponent'> & ScrollOptions & {
    renderList: WebRenderer | NativeRenderer;
    refScrollView?: Ref<ScrollHost> | Ref<ScrollViewInstance>;
    ItemSeparatorComponent?: RowProps<Item>['ItemSeparatorComponent'] | null;
    style?: CSSProperties & ViewStyle;
    dir?: 'ltr' | 'rtl';
    /** For native horizontal lists with a separate adjustable pager covering every item.
     * The reader traverses the selected cell’s controls, then the pager, with a bounded render window.
     */
    accessibilityPageIndex?: number;
    /** Size an Android horizontal pager to this full-width item. Omit while
     * dragging to accommodate every mounted page. Fixed heights take precedence.
     */
    autoHeightPageIndex?: number;
    /** On Android, use the native horizontal scroll actions to traverse a fixed-width
     * rail one window at a time. For a bounded rail or tab strip, supply its page
     * size to keep the current page in reading order during touch passthrough.
     * A longer dataset falls back to the normal reader policy.
     */
    accessibilityScrollMode?: 'all' | 'window' | {
        pageSize: number;
    };
    /** Reveal the selected Android tab on selection changes, preserving manual scrolling. */
    selectedTabIndex?: number;
    /** Logical scroll offset for a measured group containing the selected Android tab.
     * Applied on selection or geometry changes. Manual scrolling remains free.
     */
    selectedTabOffset?: number;
    /** Non-interactive content shown until an Android horizontal list has laid out its initial page. */
    loadingPlaceholder?: ReactElement;
    /** Keep the Android preview until the initial cell reports a display or error.
     * Omit for synchronous content. Release on a page change or a manual drag.
     */
    initialContentReady?: boolean;
    /** Paging controls and edge fades for a horizontal rail on wide pointer-driven web layouts. */
    scrollControls?: {
        previousLabel: string;
        nextLabel: string;
        /** Reserve a separate row when controls must leave item labels and actions uncovered. */
        placement?: 'overlay' | 'below';
    };
    accessibilityLabel?: string;
    indicatorStyle?: 'black' | 'white' | 'default';
    onRefresh?: () => void;
    refreshing?: boolean;
    ref?: Ref<FastListRef>;
};
export declare function TrailingSeparator<Item>({ component: Separator, item, renderList, }: {
    component: NonNullable<FastListProps<Item>['ItemSeparatorComponent']>;
    item: Item;
    renderList: FastListProps<Item>['renderList'];
}): import("react").JSX.Element | null;
export declare function useRowHeights(): {
    height: number | undefined;
    measure: (cell: object, next?: number) => void;
};
export declare function useMeasureRowHeight(publish: (height: number) => void, recyclerKey?: string): (cell: object, next?: number) => void;
export declare function measureSupplement(slot: FastListProps<unknown>['ListHeaderComponent'], wrap: (element: ReactElement) => ReactElement): ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | null | undefined;
export declare function useListRenderer<Item>(renderItem: FastListProps<Item>['renderItem'], extraData: unknown, getFixedItemSize: FastListProps<Item>['getFixedItemSize']): {
    renderItem: FastListProps<Item>['renderItem'];
    extraData: {
        renderItem: FastListProps<Item>['renderItem'];
        extraData: unknown;
        getFixedItemSize: FastListProps<Item>['getFixedItemSize'];
    };
};
export declare function useListDefaults<Item>({ ref, horizontal, ItemSeparatorComponent, estimatedItemSize, getFixedItemSize, indicatorStyle, ...props }: FastListProps<Item>, localRef?: Ref<FastListRef>): Omit<FastListProps<Item>, 'ItemSeparatorComponent' | 'ref'> & {
    ItemSeparatorComponent?: NonNullable<FastListProps<Item>['ItemSeparatorComponent']>;
    estimatedItemSize: number;
    ref: RefCallback<FastListRef | null>;
};
export {};
//# sourceMappingURL=fast-list.shared.d.ts.map