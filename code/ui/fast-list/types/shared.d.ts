import type { LegendListProps, LegendListRef, NativeScrollEvent } from '@legendapp/list/react';
import type { LegendListProps as NativeListProps } from '@legendapp/list/react-native';
import type { ViewStyle } from '@thestralui/react-native-types';
import { type CSSProperties, type ReactElement, type Ref, type RefCallback } from 'react';
export type FastListRef = Pick<LegendListRef, 'scrollToOffset' | 'scrollToIndex'>;
type ScrollHandler = (event: {
    nativeEvent: Pick<NativeScrollEvent, 'contentOffset' | 'contentSize' | 'layoutMeasurement'>;
}) => void;
export type FastListProps<Item> = Pick<LegendListProps<Item>, 'ListHeaderComponent' | 'ListFooterComponent' | 'onEndReached' | 'onEndReachedThreshold' | 'scrollEventThrottle' | 'estimatedItemSize' | 'getFixedItemSize' | 'getItemType' | 'extraData' | 'horizontal' | 'initialScrollAtEnd' | 'initialScrollIndex' | 'initialScrollOffset' | 'snapToIndices' | 'keyExtractor' | 'showsHorizontalScrollIndicator' | 'showsVerticalScrollIndicator'> & Pick<NativeListProps<Item>, 'role' | 'bounces' | 'snapToInterval' | 'decelerationRate' | 'disableIntervalMomentum' | 'onLoad' | 'keyboardShouldPersistTaps'> & {
    onScroll?: ScrollHandler;
    onScrollBeginDrag?: ScrollHandler;
    onScrollEndDrag?: ScrollHandler;
    onMomentumScrollEnd?: ScrollHandler;
    refScrollView?: LegendListProps<Item>['refScrollView'] | NativeListProps<Item>['refScrollView'];
    data: readonly Item[];
    renderItem: NonNullable<LegendListProps<Item>['renderItem']>;
    ItemSeparatorComponent?: LegendListProps<Item>['ItemSeparatorComponent'] | null;
    style?: CSSProperties & ViewStyle;
    dir?: 'ltr' | 'rtl';
    /** For iOS horizontal lists with a separate adjustable pager covering every item.
     * VoiceOver traverses the selected cell's controls, then the pager, with a bounded render window.
     */
    accessibilityPageIndex?: number;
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
export declare function useRowHeights(): {
    height: number | undefined;
    measure: (cell: object, next?: number) => void;
};
export declare function useMeasureRowHeight(publish: (height: number) => void): (cell: object, next?: number) => void;
export declare function measureSupplement(slot: FastListProps<unknown>['ListHeaderComponent'], wrap: (element: ReactElement) => ReactElement): ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | null | undefined;
export declare function useListRenderer<Item>(renderItem: FastListProps<Item>['renderItem'], extraData: unknown, getFixedItemSize: FastListProps<Item>['getFixedItemSize']): {
    renderItem: (props: import("@legendapp/list/react").LegendListRenderItemProps<Item, string | undefined>) => React.ReactNode;
    extraData: {
        renderItem: (props: import("@legendapp/list/react").LegendListRenderItemProps<Item, string | undefined>) => React.ReactNode;
        extraData: unknown;
        getFixedItemSize: ((item: Item, index: number, type: string | undefined) => number | undefined) | undefined;
    };
};
export declare function useListDefaults<Item>({ ref, horizontal, ItemSeparatorComponent, estimatedItemSize, getFixedItemSize, indicatorStyle, ...props }: FastListProps<Item>, localRef?: Ref<FastListRef>): Omit<FastListProps<Item>, 'ItemSeparatorComponent' | 'ref'> & {
    ItemSeparatorComponent?: NonNullable<FastListProps<Item>['ItemSeparatorComponent']>;
    estimatedItemSize: number;
    ref: RefCallback<FastListRef | null>;
};
export {};
//# sourceMappingURL=shared.d.ts.map