import type { ComponentType, CSSProperties, ReactElement, ReactNode, RefCallback, ComponentRef, HTMLAttributes } from 'react';
export type ListRow<Item> = {
    data: readonly Item[];
    item: Item;
    index: number;
    type: string | undefined;
    extraData: unknown;
};
export type ListRange = {
    startBuffered: number;
    endBuffered: number;
    contentLength: number;
    scrollLength: number;
    scroll: number;
    data: readonly unknown[];
    positionAtIndex(index: number): number;
    sizeAtIndex(index: number): number;
};
export type ListScrollEvent = {
    contentOffset: {
        x: number;
        y: number;
    };
    contentSize: {
        width: number;
        height: number;
    };
    layoutMeasurement: {
        width: number;
        height: number;
    };
};
type ScrollHandler = (event: {
    nativeEvent: ListScrollEvent;
}) => void;
type IndexTarget = {
    index: number;
    viewOffset?: number;
    viewPosition?: number;
    viewPositionFallback?: 'start' | 'end';
};
export type FastListRef = {
    scrollToOffset(options: {
        offset: number;
        animated?: boolean;
    }): Promise<void>;
    scrollToIndex(options: IndexTarget & {
        animated?: boolean;
    }): Promise<void>;
};
export type ListRef = FastListRef & {
    getState(): ListRange;
    getNativeScrollRef(): {
        readonly scrollLeft: number;
        readonly scrollWidth: number;
        scrollTo(options: {
            x: number;
            animated: boolean;
        }): void;
        scrollToEnd(options: {
            animated: boolean;
        }): void;
    } | null;
    scrollIndexIntoView(options: {
        index: number;
        animated?: boolean;
    }): Promise<void>;
};
type Supplement = ComponentType | ReactElement | null;
export type RowProps<Item> = {
    data: readonly Item[];
    renderItem: (row: ListRow<Item>) => ReactNode;
    ListHeaderComponent?: Supplement;
    ListFooterComponent?: Supplement;
    ItemSeparatorComponent?: ComponentType<{
        leadingItem: Item;
    }>;
    onEndReached?: ((info: {
        distanceFromEnd: number;
    }) => void) | null;
    onEndReachedThreshold?: number | null;
    scrollEventThrottle?: number;
    estimatedItemSize?: number;
    getFixedItemSize?: (item: Item, index: number, type: string | undefined) => number | undefined;
    getItemType?: (item: Item, index: number) => string | undefined;
    extraData?: unknown;
    horizontal?: boolean;
    initialScrollAtEnd?: boolean;
    initialScrollIndex?: number | IndexTarget;
    initialScrollOffset?: number;
    snapToIndices?: number[];
    keyExtractor?: (item: Item, index: number) => string;
    showsHorizontalScrollIndicator?: boolean;
    showsVerticalScrollIndicator?: boolean;
    onScroll?: ScrollHandler;
    onScrollBeginDrag?: ScrollHandler;
    onScrollEndDrag?: ScrollHandler;
    onMomentumScrollEnd?: ScrollHandler;
    onLoad?: (info: {
        elapsedTimeInMs: number;
    }) => void;
};
export type RecyclerProps<Item> = RowProps<Item> & {
    recycleItems?: boolean;
    rtl?: boolean;
};
export type ScrollHost = ComponentRef<'span'> | {
    getScrollableNode(): ComponentRef<'span'> | null;
};
export type WebListProps<Item> = RecyclerProps<Item> & Pick<HTMLAttributes<ComponentRef<'div'>>, 'onLoad' | 'onTouchStart' | 'onTouchCancel' | 'onTouchEnd' | 'tabIndex' | 'role' | 'dir' | 'aria-label' | 'aria-busy'> & {
    ref?: RefCallback<FastListRef>;
    refScrollView?: RefCallback<ScrollHost>;
    style?: CSSProperties;
    contentContainerStyle?: CSSProperties;
    ListHeaderComponentStyle?: CSSProperties;
    ListFooterComponentStyle?: CSSProperties;
};
export type WebRenderer = {
    List: <Item>(props: WebListProps<Item>) => ReactElement | null;
    useIsLastItem(): boolean;
};
export {};
//# sourceMappingURL=fast-list.types.d.ts.map